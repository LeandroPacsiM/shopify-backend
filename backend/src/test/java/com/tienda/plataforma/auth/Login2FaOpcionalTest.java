package com.tienda.plataforma.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.dto.ChallengeResponse;
import com.tienda.plataforma.auth.dto.ConfirmarTotpRequest;
import com.tienda.plataforma.auth.dto.CredencialesRequest;
import com.tienda.plataforma.auth.dto.LoginRequest;
import com.tienda.plataforma.auth.dto.TotpLoginRequest;
import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.auth.service.AuthService;
import com.tienda.plataforma.auth.service.AuthService.SesionEmitida;
import com.tienda.plataforma.shared.exception.ConflictoException;
import com.tienda.plataforma.shared.security.CryptoService;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;
import com.warrenstrange.googleauth.GoogleAuthenticator;

/**
 * 2FA opcional e independiente: sin activar, el login es solo password y
 * la sesión nace completa (crea tienda, refresh completo). Quien activó
 * 2FA pasa a necesitar el código para entrar; el password solo ya no abre
 * sesión ni desbloquea nada.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class Login2FaOpcionalTest {

	@Autowired
	AuthService authService;
	@Autowired
	UsuarioRepository usuarios;
	@Autowired
	TiendaRepository tiendas;
	@Autowired
	TiendaUsuarioRepository tiendaUsuarios;
	@Autowired
	PasswordEncoder passwordEncoder;
	@Autowired
	JwtService jwtService;
	@Autowired
	CryptoService cryptoService;
	@Autowired
	MockMvc mvc;

	private final GoogleAuthenticator google = new GoogleAuthenticator();

	private String crearUsuario(boolean emailVerificado) {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		String email = "opt2fa-" + tag + "@example.com";
		Usuario usuario = new Usuario();
		usuario.setEmail(email);
		usuario.setPasswordHash(passwordEncoder.encode("Secreta123"));
		usuario.setNombre("Dos");
		usuario.setApellido("Fa");
		usuario.setActivo(true);
		usuario.setEmailVerificado(emailVerificado);
		usuario.setTotpHabilitado(false);
		usuario.setIntentosFallidos(0);
		usuarios.save(usuario);
		return email;
	}

	@Test
	void sinTotpElPasswordBastaYLaSesionNaceCompleta() throws Exception {
		String email = crearUsuario(true);

		// 1. Login: sin challenge, directo.
		ChallengeResponse challenge = authService.login(new LoginRequest(email, "Secreta123"));
		assertFalse(challenge.requiereTotp());
		assertFalse(challenge.totpEnrolado());

		// 2. Paso 2 sin código: sesión COMPLETA (el 2FA ya no limita).
		SesionEmitida sesion = authService.verificarTotpLogin(
				new TotpLoginRequest(email, "Secreta123", null, null), null, null);
		assertNotNull(sesion.accessToken());
		assertEquals(JwtService.MFA_COMPLETA,
				jwtService.verificarStaff(sesion.accessToken()).getClaim("mfa").asString());

		// 3. La sesión completa crea tienda: el creador nace STORE_OWNER.
		String slug = "opt2fa-" + UUID.randomUUID().toString().substring(0, 8);
		mvc.perform(post("/auth/tiendas")
				.contentType(MediaType.APPLICATION_JSON)
				.header("Authorization", "Bearer " + sesion.accessToken())
				.content("{\"nombre\":\"Opt " + slug + "\",\"slug\":\"" + slug + "\"}"))
				.andExpect(status().isCreated());
		Long tiendaId = tiendas.findBySlug(slug).orElseThrow().getId();
		Long usuarioId = usuarios.findByEmail(email).orElseThrow().getId();
		assertEquals(TiendaUsuario.STORE_OWNER, tiendaUsuarios
				.findByTiendaIdAndUsuarioId(tiendaId, usuarioId).orElseThrow().getRolTienda());

		// 4. Refresh: sigue completa.
		SesionEmitida renovada = authService.refresh(sesion.refreshPlano(), null, null);
		assertEquals(JwtService.MFA_COMPLETA,
				jwtService.verificarStaff(renovada.accessToken()).getClaim("mfa").asString());
	}

	@Test
	void conTotpElPasswordSoloYaNoAbre() throws Exception {
		String email = crearUsuario(true);

		// Enrola 2FA (opcional, desde el panel).
		authService.iniciarEnrolamiento(new CredencialesRequest(email, "Secreta123"));
		String secreto = cryptoService.descifrar(
				usuarios.findByEmail(email).orElseThrow().getTotpSecret());
		int alta = google.getTotpPassword(secreto);
		assertTrue(authService.confirmarEnrolamiento(new ConfirmarTotpRequest(email, "Secreta123",
				String.format("%06d", alta))).habilitado());

		// 1. Login: ahora sí pide código.
		ChallengeResponse challenge = authService.login(new LoginRequest(email, "Secreta123"));
		assertTrue(challenge.requiereTotp());
		assertTrue(challenge.totpEnrolado());

		// 2. Password sin código: ya no abre sesión (409).
		assertThrows(ConflictoException.class, () -> authService.verificarTotpLogin(
				new TotpLoginRequest(email, "Secreta123", null, null), null, null));

		// 3. Con código válido: entra con sesión completa.
		String secreto2 = cryptoService.descifrar(
				usuarios.findByEmail(email).orElseThrow().getTotpSecret());
		int codigo = google.getTotpPassword(secreto2);
		SesionEmitida sesion = authService.verificarTotpLogin(
				new TotpLoginRequest(email, "Secreta123", String.format("%06d", codigo), null),
				null, null);
		assertNotNull(sesion.accessToken());
		assertEquals(JwtService.MFA_COMPLETA,
				jwtService.verificarStaff(sesion.accessToken()).getClaim("mfa").asString());
	}
}
