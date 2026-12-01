package com.tienda.plataforma.platform.chat.service;

import java.time.Instant;
import java.util.Base64;
import java.util.List;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.platform.chat.entity.PlatformChatConversacion;
import com.tienda.plataforma.platform.chat.entity.PlatformChatMensaje;
import com.tienda.plataforma.platform.chat.repository.PlatformChatConversacionRepository;
import com.tienda.plataforma.platform.chat.repository.PlatformChatMensajeRepository;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.shared.exception.SolicitudInvalidaException;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;
import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;

@Service
public class PlatformChatService {

	private final PlatformChatConversacionRepository conversaciones;
	private final PlatformChatMensajeRepository mensajes;
	private final TiendaRepository tiendas;
	private final UsuarioRepository usuarios;
	private final TiendaUsuarioRepository vinculos;
	private final SimpMessagingTemplate messaging;

	public PlatformChatService(PlatformChatConversacionRepository conversaciones,
			PlatformChatMensajeRepository mensajes, TiendaRepository tiendas, UsuarioRepository usuarios,
			TiendaUsuarioRepository vinculos, SimpMessagingTemplate messaging) {
		this.conversaciones = conversaciones;
		this.mensajes = mensajes;
		this.tiendas = tiendas;
		this.usuarios = usuarios;
		this.vinculos = vinculos;
		this.messaging = messaging;
	}

	@Transactional
	public PlatformChatConversacion obtenerOCrear(Long tiendaId, Long storeownerUsuarioId) {
		return conversaciones.findByTiendaIdAndStoreownerUsuarioId(tiendaId, storeownerUsuarioId).orElseGet(() -> {
			PlatformChatConversacion c = new PlatformChatConversacion();
			c.setTiendaId(tiendaId);
			c.setStoreownerUsuarioId(storeownerUsuarioId);
			return conversaciones.save(c);
		});
	}

	public Long resolverStoreowner(Long tiendaId) {
		return vinculos.findByTiendaId(tiendaId).stream()
				.filter(v -> TiendaUsuario.STORE_OWNER.equals(v.getRolTienda()))
				.map(v -> v.getUsuario().getId()).findFirst().orElse(null);
	}

	@Transactional
	public PlatformChatConversacion obtenerOCrearPorTienda(Long tiendaId) {
		Long owner = resolverStoreowner(tiendaId);
		if (owner == null) throw new NoEncontradoException("storeowner");
		return obtenerOCrear(tiendaId, owner);
	}

	@Transactional
	public PlatformChatMensaje enviarComoStoreownerPorTienda(Long tiendaId, EnviarPlatformMensajeRequest req) {
		PlatformChatConversacion conv = obtenerOCrearPorTienda(tiendaId);
		return enviarComoStoreowner(tiendaId, conv.getStoreownerUsuarioId(), req);
	}

	@Transactional
	public List<PlatformChatMensaje> listarMensajesPorTienda(Long tiendaId) {
		PlatformChatConversacion conv = obtenerOCrearPorTienda(tiendaId);
		return listarMensajes(tiendaId, conv.getId());
	}

	@Transactional
	public PlatformChatMensaje enviarComoStoreowner(Long tiendaId, Long storeownerUsuarioId, EnviarPlatformMensajeRequest req) {
		PlatformChatConversacion conv = obtenerOCrear(tiendaId, storeownerUsuarioId);
		PlatformChatMensaje m = guardar(conv, "storeowner", storeownerUsuarioId, req);
		conv.setActualizadoEn(Instant.now());
		conversaciones.save(conv);
		push(conv.getTiendaId(), m);
		return m;
	}

	@Transactional
	public PlatformChatMensaje enviarComoAdmin(Long tiendaId, Long conversacionId, Long adminId, EnviarPlatformMensajeRequest req) {
		PlatformChatConversacion conv = conversaciones.findById(conversacionId)
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (!conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		PlatformChatMensaje m = guardar(conv, "platform_admin", adminId, req);
		conv.setActualizadoEn(Instant.now());
		conversaciones.save(conv);
		push(conv.getTiendaId(), m);
		return m;
	}

	@Transactional(readOnly = true)
	public List<PlatformChatMensaje> listarMensajes(Long tiendaId, Long conversacionId) {
		PlatformChatConversacion conv = conversaciones.findById(conversacionId)
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (tiendaId != null && !conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		return mensajes.findByConversacionIdOrderByCreadoEnAsc(conversacionId);
	}

	@Transactional(readOnly = true)
	public byte[] imagenMensajeAdmin(Long mensajeId) {
		PlatformChatMensaje m = mensajes.findById(mensajeId).orElseThrow(() -> new NoEncontradoException("mensaje"));
		return m.getImagenDatos();
	}

	@Transactional(readOnly = true)
	public String mimeImagenAdmin(Long mensajeId) {
		PlatformChatMensaje m = mensajes.findById(mensajeId).orElseThrow(() -> new NoEncontradoException("mensaje"));
		return m.getImagenMime();
	}

	@Transactional(readOnly = true)
	public byte[] imagenMensaje(Long tiendaId, Long mensajeId) {
		PlatformChatMensaje m = mensajes.findById(mensajeId).orElseThrow(() -> new NoEncontradoException("mensaje"));
		PlatformChatConversacion conv = conversaciones.findById(m.getConversacionId())
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (!conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		return m.getImagenDatos();
	}

	@Transactional(readOnly = true)
	public String mimeImagen(Long tiendaId, Long mensajeId) {
		PlatformChatMensaje m = mensajes.findById(mensajeId).orElseThrow(() -> new NoEncontradoException("mensaje"));
		PlatformChatConversacion conv = conversaciones.findById(m.getConversacionId())
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (!conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		return m.getImagenMime();
	}

	@Transactional(readOnly = true)
	public List<ConversacionResumen> listarConversaciones() {
		return conversaciones.findAllByOrderByActualizadoEnDesc().stream().map(c -> {
			Tienda t = tiendas.findById(c.getTiendaId()).orElse(null);
			Usuario u = usuarios.findById(c.getStoreownerUsuarioId()).orElse(null);
			List<PlatformChatMensaje> ms = mensajes.findByConversacionIdOrderByCreadoEnAsc(c.getId());
			String ultimo = ms.isEmpty() ? null : ms.get(ms.size() - 1).getTexto();
			if (ultimo == null && !ms.isEmpty() && ms.get(ms.size() - 1).getImagenDatos() != null) ultimo = "[imagen]";
			int noLeidos = (int) ms.stream()
					.filter(m -> "storeowner".equals(m.getAutorTipo()) && m.getLeidoEn() == null).count();
			return new ConversacionResumen(c.getId(), c.getTiendaId(),
					t == null ? "" : t.getNombre(), t == null ? "" : t.getSlug(),
					c.getStoreownerUsuarioId(), u == null ? "" : (u.getNombre() + " " + (u.getApellido() == null ? "" : u.getApellido())).trim(),
					u == null ? "" : u.getEmail(), ultimo, noLeidos, c.getActualizadoEn());
		}).toList();
	}

	@Transactional
	public void marcarLeidos(Long conversacionId, String tipo) {
		PlatformChatConversacion conv = conversaciones.findById(conversacionId)
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		Instant ahora = Instant.now();
		mensajes.findByConversacionIdOrderByCreadoEnAsc(conversacionId).stream()
				.filter(m -> !tipo.equals(m.getAutorTipo()) && m.getLeidoEn() == null)
				.forEach(m -> { m.setLeidoEn(ahora); mensajes.save(m); });
	}

	private PlatformChatMensaje guardar(PlatformChatConversacion conv, String autorTipo, Long autorId, EnviarPlatformMensajeRequest req) {
		String texto = req == null || req.texto() == null ? null : req.texto().trim();
		if (texto != null && texto.isEmpty()) texto = null;
		byte[] datos = null;
		String mime = null;
		if (req != null && req.imagenBase64() != null && !req.imagenBase64().isBlank()) {
			try {
				datos = Base64.getDecoder().decode(req.imagenBase64());
			} catch (IllegalArgumentException e) {
				throw new SolicitudInvalidaException("imagen inválida");
			}
			if (datos.length > 2 * 1024 * 1024) {
				throw new SolicitudInvalidaException("imagen muy pesada (máximo 2 MB)");
			}
			mime = req.imagenMime();
			if (mime == null || (!mime.equals("image/jpeg") && !mime.equals("image/png") && !mime.equals("image/webp"))) {
				throw new SolicitudInvalidaException("tipo de imagen no permitido");
			}
		}
		if (texto == null && datos == null) {
			throw new SolicitudInvalidaException("mensaje vacío");
		}
		PlatformChatMensaje m = new PlatformChatMensaje();
		m.setConversacionId(conv.getId());
		m.setAutorTipo(autorTipo);
		m.setAutorId(autorId);
		m.setTexto(texto);
		m.setImagenDatos(datos);
		m.setImagenMime(mime);
		return mensajes.save(m);
	}

	private void push(Long tiendaId, PlatformChatMensaje m) {
		String slug = tiendas.findById(tiendaId).map(t -> t.getSlug()).orElse(String.valueOf(tiendaId));
		java.util.Map<String, Object> payload = new java.util.LinkedHashMap<>();
		payload.put("id", m.getId());
		payload.put("autorTipo", m.getAutorTipo());
		payload.put("autorId", m.getAutorId());
		payload.put("texto", m.getTexto());
		payload.put("tieneImagen", m.getImagenDatos() != null);
		payload.put("imagenMime", m.getImagenMime());
		payload.put("creadoEn", m.getCreadoEn().toString());
		payload.put("conversacionId", m.getConversacionId());
		payload.put("tiendaSlug", slug);
		// Sala por tienda: mensajes en tiempo real de la conversación abierta.
		messaging.convertAndSend("/topic/platform-chat/" + slug, (Object) payload);
		// Sala global: solo el admin la escucha para refrescar la lista de
		// conversaciones (incluye las que se crean con el primer mensaje).
		messaging.convertAndSend("/topic/platform-chat", (Object) payload);
	}

	public record EnviarPlatformMensajeRequest(String texto, String imagenBase64, String imagenMime) {
	}

	public record ConversacionResumen(Long id, Long tiendaId, String tiendaNombre, String tiendaSlug,
			Long storeownerUsuarioId, String storeownerNombre, String storeownerEmail,
			String ultimoMensaje, int noLeidos, Instant actualizadoEn) {
	}
}