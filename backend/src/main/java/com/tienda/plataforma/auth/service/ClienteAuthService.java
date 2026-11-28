package com.tienda.plataforma.auth.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.entity.ClienteSesion;
import com.tienda.plataforma.auth.repository.ClienteSesionRepository;
import com.tienda.plataforma.auth.repository.CodigoClienteRepository;
import com.tienda.plataforma.shared.exception.ConflictoException;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.shared.exception.SolicitudInvalidaException;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Cliente;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

/**
 * RF-AUTH-10 (Fase 3): CUSTOMER con registro normal (nombre/correo/
 * contrasena). La cuenta pertenece a una sola tienda
 * (UNIQUE(tienda_id,email)): el mismo email en otra tienda es otra
 * cuenta con otra contrasena. Inerte con `auth.customer.enabled=false`
 * (404). Nunca loguea contrasenas. Verificacion de email y lockout
 * pendientes (Fase 4, Brevo).
 */
@Service
public class ClienteAuthService {

	public static final long REFRESH_DIAS = 7;
	public static final Duration LIMPIEZA_GRACIA = Duration.ofDays(7);

	private final boolean habilitado;
	private final ClienteRepository clientes;
	private final TiendaRepository tiendas;
	private final CodigoClienteRepository codigos;
	private final ClienteSesionRepository sesiones;
	private final PasswordEncoder passwords;
	private final JwtService jwtService;
	private final SecureRandom aleatorio = new SecureRandom();

	public ClienteAuthService(@Value("${auth.customer.enabled:false}") boolean habilitado,
			ClienteRepository clientes, TiendaRepository tiendas,
			CodigoClienteRepository codigos, ClienteSesionRepository sesiones,
			PasswordEncoder passwords, JwtService jwtService) {
		this.habilitado = habilitado;
		this.clientes = clientes;
		this.tiendas = tiendas;
		this.codigos = codigos;
		this.sesiones = sesiones;
		this.passwords = passwords;
		this.jwtService = jwtService;
	}

	public record SesionClienteEmitida(String access, String refreshPlano, Long clienteId, Long tiendaId) {
	}

	private void exigirHabilitado() {
		if (!habilitado) {
			throw new NoEncontradoException("recurso");
		}
	}

	static String normalizar(String email) {
		return email.trim().toLowerCase();
	}

	/**
	 * Crea la cuenta en la tienda y emite sesion. 409 si el email ya tiene
	 * cuenta en ESA tienda (en otra tienda es otra cuenta).
	 */
	@Transactional
	public SesionClienteEmitida registrar(String tiendaSlug, String nombre, String email,
			String password, String ip, String agente) {
		exigirHabilitado();
		Tienda tienda = tiendas.findBySlug(tiendaSlug.trim().toLowerCase())
				.orElseThrow(() -> new NoEncontradoException("tienda"));
		String mail = normalizar(email);
		if (password == null || password.length() < 8 || password.length() > 100) {
			throw new SolicitudInvalidaException("contrasena invalida");
		}
		if (clientes.findByTiendaIdAndEmail(tienda.getId(), mail).isPresent()) {
			throw new ConflictoException("cuenta existente");
		}
		Cliente cliente = new Cliente();
		cliente.setTienda(tienda);
		cliente.setEmail(mail);
		if (nombre != null && !nombre.isBlank()) {
			cliente.setNombre(nombre.trim());
		}
		cliente.setAceptaMarketing(false);
		cliente.setPasswordHash(passwords.encode(password));
		try {
			clientes.save(cliente);
		} catch (DataIntegrityViolationException e) {
			throw new ConflictoException("cuenta existente");
		}
		return emitirSesion(cliente, UUID.randomUUID(), ip, agente);
	}

	/**
	 * Login con email+contrasena. 401 generico siempre (no revela si el
	 * email existe ni si la cuenta es del flujo anterior sin contrasena).
	 */
	@Transactional
	public SesionClienteEmitida login(String tiendaSlug, String email, String password,
			String ip, String agente) {
		exigirHabilitado();
		Tienda tienda = tiendas.findBySlug(tiendaSlug.trim().toLowerCase())
				.orElseThrow(() -> new NoEncontradoException("tienda"));
		String mail = normalizar(email);
		Cliente cliente = clientes.findByTiendaIdAndEmail(tienda.getId(), mail).orElse(null);
		if (cliente == null || cliente.getPasswordHash() == null || password == null
				|| !passwords.matches(password, cliente.getPasswordHash())) {
			throw new NoAutorizadoException("credenciales invalidas");
		}
		return emitirSesion(cliente, UUID.randomUUID(), ip, agente);
	}

	/** Reusar refresh revoca la familia; el 401 no revierte esa revocacion. */
	@Transactional(noRollbackFor = NoAutorizadoException.class)
	public SesionClienteEmitida refresh(String refreshPlano, String ip, String agente) {
		exigirHabilitado();
		ClienteSesion sesion = sesiones.findByTokenHash(sha256(refreshPlano.trim()))
				.orElseThrow(() -> new NoAutorizadoException("sesion invalida"));
		if (sesion.getReemplazadoPor() != null) {
			revocarFamilia(sesion.getFamiliaId(), "reuso");
			throw new NoAutorizadoException("sesion invalida");
		}
		if (!sesion.vigente(Instant.now())) {
			throw new NoAutorizadoException("sesion invalida");
		}
		SesionClienteEmitida nueva = emitirSesion(sesion.getCliente(), sesion.getFamiliaId(),
				ip, agente);
		sesion.setRevocadoEn(Instant.now());
		sesion.setMotivoRevocacion("rotacion");
		sesiones.save(sesion);
		ClienteSesion nuevaFila = sesiones.findByTokenHash(sha256(nueva.refreshPlano()))
				.orElseThrow();
		sesion.setReemplazadoPor(nuevaFila);
		sesiones.save(sesion);
		return nueva;
	}

	@Transactional
	public void logout(String refreshPlano) {
		exigirHabilitado();
		if (refreshPlano == null) {
			return;
		}
		sesiones.findByTokenHash(sha256(refreshPlano.trim())).ifPresent(sesion -> {
			sesion.setRevocadoEn(Instant.now());
			sesion.setMotivoRevocacion("logout");
			sesiones.save(sesion);
		});
	}

	private SesionClienteEmitida emitirSesion(Cliente cliente, UUID familia, String ip,
			String agente) {
		String plano = generarRefresh();
		ClienteSesion sesion = new ClienteSesion();
		sesion.setCliente(cliente);
		sesion.setTokenHash(sha256(plano));
		sesion.setFamiliaId(familia);
		sesion.setExpiraEn(Instant.now().plusSeconds(REFRESH_DIAS * 24 * 60 * 60));
		sesion.setIp(ip);
		sesion.setUserAgent(agente);
		sesion.setCreadoEn(Instant.now());
		sesiones.save(sesion);
		return new SesionClienteEmitida(
				jwtService.accesoCliente(cliente.getId(), cliente.getTienda().getId()),
				plano, cliente.getId(), cliente.getTienda().getId());
	}

	private void revocarFamilia(UUID familia, String motivo) {
		for (ClienteSesion s : sesiones.findByFamiliaId(familia)) {
			if (s.getRevocadoEn() == null) {
				s.setRevocadoEn(Instant.now());
				s.setMotivoRevocacion(motivo);
				sesiones.save(s);
			}
		}
	}

	/** Purga codigos vencidos a diario; sesiones con la gracia de reuso (7d). */
	@Scheduled(cron = "0 20 3 * * *")
	@Transactional
	public void limpiarExpirados() {
		codigos.deleteByExpiraEnBefore(Instant.now());
		sesiones.deleteByExpiraEnBefore(Instant.now().minus(LIMPIEZA_GRACIA));
	}

	private String generarRefresh() {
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
