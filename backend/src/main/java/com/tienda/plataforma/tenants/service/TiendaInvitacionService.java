package com.tienda.plataforma.tenants.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.dto.InvitacionCreadaResponse;
import com.tienda.plataforma.auth.dto.InvitacionResponse;
import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.realtime.NotificacionService;
import com.tienda.plataforma.shared.auditoria.AuditoriaService;
import com.tienda.plataforma.shared.exception.ConflictoException;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.shared.exception.ProhibidoException;
import com.tienda.plataforma.shared.mail.MailService;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaInvitacion;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaInvitacionRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/**
 * Invitaciones a staff por email (Fase 4). Solo el STORE_OWNER invita y
 * solo como `staff`; sin expiración por ahora. El invitado con cuenta ve
 * la invitación en su buzón (`/auth/invitaciones/recibidas`); sin cuenta,
 * el correo lo manda a registrarse y la invitación lo espera en el buzón.
 * El token plano solo viaja en el correo (y en la respuesta de creación,
 * una vez); en BD solo su hash.
 */
@Service
public class TiendaInvitacionService {

	private static final Logger LOG = LoggerFactory.getLogger(TiendaInvitacionService.class);

	private final TiendaInvitacionRepository invitaciones;
	private final TiendaUsuarioRepository vinculos;
	private final UsuarioRepository usuarios;
	private final TiendaRepository tiendas;
	private final AuditoriaService auditoria;
	private final NotificacionService notificaciones;
	private final MailService correo;
	private final String frontendUrl;
	private final SecureRandom aleatorio = new SecureRandom();

	public TiendaInvitacionService(TiendaInvitacionRepository invitaciones,
			TiendaUsuarioRepository vinculos, UsuarioRepository usuarios,
			TiendaRepository tiendas, AuditoriaService auditoria,
			NotificacionService notificaciones, MailService correo,
			@Value("${app.frontend.url:http://localhost:5173}") String frontendUrl) {
		this.invitaciones = invitaciones;
		this.vinculos = vinculos;
		this.usuarios = usuarios;
		this.tiendas = tiendas;
		this.auditoria = auditoria;
		this.notificaciones = notificaciones;
		this.correo = correo;
		this.frontendUrl = frontendUrl.endsWith("/")
				? frontendUrl.substring(0, frontendUrl.length() - 1)
				: frontendUrl;
	}

	@Transactional(readOnly = true)
	public List<InvitacionResponse> listarEnviadas(Long tiendaId) {
		return invitaciones.findByTiendaIdOrderByCreadoEnDesc(tiendaId).stream()
				.map(this::responder).toList();
	}

	@Transactional
	public InvitacionCreadaResponse invitar(Long tiendaId, Long ownerId, String email) {
		Tienda tienda = tiendas.findById(tiendaId)
				.orElseThrow(() -> new NoEncontradoException("tienda"));
		String mail = normalizar(email);
		usuarios.findByEmail(mail).ifPresent(u -> {
			if (vinculos.findByTiendaIdAndUsuarioId(tiendaId, u.getId()).isPresent()) {
				throw new ConflictoException("ya es miembro");
			}
		});
		boolean pendiente = invitaciones.findByTiendaIdOrderByCreadoEnDesc(tiendaId).stream()
				.anyMatch(i -> TiendaInvitacion.PENDIENTE.equals(i.getEstado())
						&& mail.equals(i.getEmail()));
		if (pendiente) {
			throw new ConflictoException("invitación pendiente");
		}
		String plano = generarToken();
		TiendaInvitacion invitacion = new TiendaInvitacion();
		invitacion.setTienda(tienda);
		invitacion.setEmail(mail);
		invitacion.setRol(TiendaInvitacion.ROL_STAFF);
		invitacion.setTokenHash(sha256(plano));
		invitacion.setEstado(TiendaInvitacion.PENDIENTE);
		invitacion.setCreadaPor(usuarios.findById(ownerId)
				.orElseThrow(() -> new NoEncontradoException("usuario")));
		invitaciones.save(invitacion);
		String url = frontendUrl + "/invitacion?token=" + plano;
		try {
			correo.enviar(mail, "Invitación a la tienda " + tienda.getNombre(),
					"<p>Te invitaron a ser staff de <b>" + tienda.getNombre()
							+ "</b>.</p><p>Si aún no tienes cuenta, regístrate primero y luego acepta aquí:</p><p><a href=\""
							+ url + "\">Aceptar invitación</a></p>");
		} catch (Exception e) {
			LOG.warn("invitación {} sin correo (tienda {})", invitacion.getId(), tiendaId);
		}
		notificaciones.notificar(tiendaId, NotificacionService.INVITACION_ENVIADA,
				Map.of("invitacionId", invitacion.getId()));
		auditoria.registrar("tienda_invitaciones", invitacion.getId(), "tienda.invitar");
		return new InvitacionCreadaResponse(invitacion.getId(), mail,
				TiendaInvitacion.PENDIENTE, plano, url);
	}

	/** Buzón del usuario: pendientes dirigidas a su email, de cualquier tienda. */
	@Transactional(readOnly = true)
	public List<InvitacionResponse> recibidas(Long usuarioId) {
		Usuario yo = usuarios.findById(usuarioId)
				.orElseThrow(() -> new NoAutorizadoException("sin autenticación"));
		return invitaciones
				.findByEmailAndEstadoOrderByCreadoEnDesc(normalizar(yo.getEmail()),
						TiendaInvitacion.PENDIENTE)
				.stream().map(this::responder).toList();
	}

	@Transactional
	public InvitacionResponse aceptar(Long invitacionId, Long usuarioId) {
		TiendaInvitacion invitacion = invitaciones.findById(invitacionId)
				.orElseThrow(() -> new NoEncontradoException("invitación"));
		if (!TiendaInvitacion.PENDIENTE.equals(invitacion.getEstado())) {
			throw new ConflictoException("ya respondida");
		}
		Usuario yo = usuarios.findById(usuarioId)
				.orElseThrow(() -> new NoAutorizadoException("sin autenticación"));
		if (!normalizar(yo.getEmail()).equals(invitacion.getEmail())) {
			throw new ProhibidoException("no es tu invitación");
		}
		Long tiendaId = invitacion.getTienda().getId();
		if (vinculos.findByTiendaIdAndUsuarioId(tiendaId, usuarioId).isEmpty()) {
			TiendaUsuario vinculo = new TiendaUsuario();
			vinculo.setTienda(invitacion.getTienda());
			vinculo.setUsuario(yo);
			vinculo.setRolTienda(TiendaUsuario.STAFF);
			vinculos.save(vinculo);
			auditoria.registrar("tienda_usuarios", vinculo.getId(), "tienda.agregar_miembro");
		}
		invitacion.setEstado(TiendaInvitacion.ACEPTADA);
		invitacion.setRespondidoEn(Instant.now());
		invitaciones.save(invitacion);
		notificaciones.notificar(tiendaId, NotificacionService.INVITACION_ACEPTADA,
				Map.of("invitacionId", invitacion.getId()));
		auditoria.registrar("tienda_invitaciones", invitacion.getId(), "tienda.invitar_aceptar");
		return responder(invitacion);
	}

	@Transactional
	public InvitacionResponse rechazar(Long invitacionId, Long usuarioId) {
		TiendaInvitacion invitacion = invitaciones.findById(invitacionId)
				.orElseThrow(() -> new NoEncontradoException("invitación"));
		if (!TiendaInvitacion.PENDIENTE.equals(invitacion.getEstado())) {
			throw new ConflictoException("ya respondida");
		}
		Usuario yo = usuarios.findById(usuarioId)
				.orElseThrow(() -> new NoAutorizadoException("sin autenticación"));
		if (!normalizar(yo.getEmail()).equals(invitacion.getEmail())) {
			throw new ProhibidoException("no es tu invitación");
		}
		invitacion.setEstado(TiendaInvitacion.RECHAZADA);
		invitacion.setRespondidoEn(Instant.now());
		invitaciones.save(invitacion);
		auditoria.registrar("tienda_invitaciones", invitacion.getId(), "tienda.invitar_rechazar");
		return responder(invitacion);
	}

	@Transactional
	public void revocar(Long tiendaId, Long invitacionId) {
		TiendaInvitacion invitacion = invitaciones.findById(invitacionId)
				.orElseThrow(() -> new NoEncontradoException("invitación"));
		if (!tiendaId.equals(invitacion.getTienda().getId())) {
			throw new NoEncontradoException("invitación");
		}
		if (!TiendaInvitacion.PENDIENTE.equals(invitacion.getEstado())) {
			throw new ConflictoException("ya respondida");
		}
		invitacion.setEstado(TiendaInvitacion.REVOCADA);
		invitacion.setRespondidoEn(Instant.now());
		invitaciones.save(invitacion);
		auditoria.registrar("tienda_invitaciones", invitacion.getId(), "tienda.invitar_revocar");
	}

	static String normalizar(String email) {
		return email.trim().toLowerCase();
	}

	private InvitacionResponse responder(TiendaInvitacion i) {
		return new InvitacionResponse(i.getId(), i.getTienda().getId(),
				i.getTienda().getSlug(), i.getTienda().getNombre(), i.getEmail(),
				i.getEstado(), i.getCreadoEn(),
				i.getCreadaPor() == null ? null : i.getCreadaPor().getEmail());
	}

	private String generarToken() {
		byte[] bytes = new byte[32];
		aleatorio.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private String sha256(String texto) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			byte[] hash = digest.digest(texto.getBytes(StandardCharsets.UTF_8));
			StringBuilder sb = new StringBuilder();
			for (byte b : hash) {
				sb.append(String.format("%02x", b));
			}
			return sb.toString();
		} catch (Exception e) {
			throw new IllegalStateException("no se pudo calcular SHA-256", e);
		}
	}
}
