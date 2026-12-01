package com.tienda.plataforma.chat.service;

import java.time.Instant;
import java.util.Base64;
import java.util.List;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.chat.dto.ChatConversacionResponse;
import com.tienda.plataforma.chat.dto.ChatMensajeResponse;
import com.tienda.plataforma.chat.dto.EnviarMensajeRequest;
import com.tienda.plataforma.chat.entity.ChatConversacion;
import com.tienda.plataforma.chat.entity.ChatMensaje;
import com.tienda.plataforma.chat.repository.ChatConversacionRepository;
import com.tienda.plataforma.chat.repository.ChatMensajeRepository;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.shared.exception.SolicitudInvalidaException;
import com.tienda.plataforma.tenants.entity.Cliente;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

@Service
public class ChatService {

	private final ChatConversacionRepository conversaciones;
	private final ChatMensajeRepository mensajes;
	private final ClienteRepository clientes;
	private final TiendaRepository tiendas;
	private final SimpMessagingTemplate messaging;

	public ChatService(ChatConversacionRepository conversaciones, ChatMensajeRepository mensajes,
			ClienteRepository clientes, TiendaRepository tiendas, SimpMessagingTemplate messaging) {
		this.conversaciones = conversaciones;
		this.mensajes = mensajes;
		this.clientes = clientes;
		this.tiendas = tiendas;
		this.messaging = messaging;
	}

	@Transactional
	public ChatConversacion obtenerOCrear(Long tiendaId, Long clienteId) {
		return conversaciones.findByTiendaIdAndClienteId(tiendaId, clienteId).orElseGet(() -> {
			ChatConversacion c = new ChatConversacion();
			c.setTiendaId(tiendaId);
			c.setClienteId(clienteId);
			return conversaciones.save(c);
		});
	}

	@Transactional
	public ChatMensajeResponse enviarComoCliente(Long tiendaId, Long clienteId, EnviarMensajeRequest req) {
		ChatConversacion conv = obtenerOCrear(tiendaId, clienteId);
		ChatMensaje m = guardarMensaje(conv, "cliente", clienteId, req);
		conv.setActualizadoEn(Instant.now());
		conversaciones.save(conv);
		push(tiendaId, m);
		return toResponse(m);
	}

	@Transactional
	public ChatMensajeResponse enviarComoAdmin(Long tiendaId, Long conversacionId, Long adminId,
			EnviarMensajeRequest req) {
		ChatConversacion conv = conversaciones.findById(conversacionId)
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (!conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		ChatMensaje m = guardarMensaje(conv, "admin", adminId, req);
		conv.setActualizadoEn(Instant.now());
		conversaciones.save(conv);
		push(tiendaId, m);
		return toResponse(m);
	}

	@Transactional(readOnly = true)
	public List<ChatMensajeResponse> listarMensajes(Long tiendaId, Long conversacionId) {
		ChatConversacion conv = conversaciones.findById(conversacionId)
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (!conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		return mensajes.findByConversacionIdOrderByCreadoEnAsc(conversacionId).stream()
				.map(this::toResponse).toList();
	}

	@Transactional(readOnly = true)
	public byte[] imagenMensaje(Long tiendaId, Long mensajeId) {
		ChatMensaje m = mensajes.findById(mensajeId)
				.orElseThrow(() -> new NoEncontradoException("mensaje"));
		ChatConversacion conv = conversaciones.findById(m.getConversacionId())
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (!conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		return m.getImagenDatos();
	}

	@Transactional(readOnly = true)
	public String mimeImagen(Long tiendaId, Long mensajeId) {
		ChatMensaje m = mensajes.findById(mensajeId)
				.orElseThrow(() -> new NoEncontradoException("mensaje"));
		ChatConversacion conv = conversaciones.findById(m.getConversacionId())
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (!conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		return m.getImagenMime();
	}

	@Transactional(readOnly = true)
	public List<ChatConversacionResponse> listarConversaciones(Long tiendaId) {
		return conversaciones.findByTiendaIdOrderByActualizadoEnDesc(tiendaId).stream()
				.map(c -> {
					Cliente cliente = clientes.findById(c.getClienteId()).orElse(null);
					List<ChatMensaje> ms = mensajes.findByConversacionIdOrderByCreadoEnAsc(c.getId());
					String ultimo = ms.isEmpty() ? null : ms.get(ms.size() - 1).getTexto();
					if (ultimo == null && !ms.isEmpty() && ms.get(ms.size() - 1).getImagenDatos() != null) {
						ultimo = "[imagen]";
					}
					int noLeidos = (int) ms.stream()
							.filter(m -> "cliente".equals(m.getAutorTipo()) && m.getLeidoEn() == null).count();
					return new ChatConversacionResponse(c.getId(), c.getTiendaId(), c.getClienteId(),
							cliente == null ? "" : (cliente.getNombre() + " " + (cliente.getApellido() == null ? "" : cliente.getApellido())).trim(),
							cliente == null ? "" : cliente.getEmail(),
							ultimo, noLeidos, c.getActualizadoEn());
				})
				.toList();
	}

	@Transactional
	public void marcarLeidos(Long tiendaId, Long conversacionId, String tipo) {
		ChatConversacion conv = conversaciones.findById(conversacionId)
				.orElseThrow(() -> new NoEncontradoException("conversación"));
		if (!conv.getTiendaId().equals(tiendaId)) {
			throw new NoAutorizadoException("sin tienda");
		}
		Instant ahora = Instant.now();
		mensajes.findByConversacionIdOrderByCreadoEnAsc(conversacionId).stream()
				.filter(m -> !tipo.equals(m.getAutorTipo()) && m.getLeidoEn() == null)
				.forEach(m -> { m.setLeidoEn(ahora); mensajes.save(m); });
	}

	private ChatMensaje guardarMensaje(ChatConversacion conv, String autorTipo, Long autorId,
			EnviarMensajeRequest req) {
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
			if (mime == null || (!mime.equals("image/jpeg") && !mime.equals("image/png")
					&& !mime.equals("image/webp"))) {
				throw new SolicitudInvalidaException("tipo de imagen no permitido");
			}
		}
		if (texto == null && datos == null) {
			throw new SolicitudInvalidaException("mensaje vacío");
		}
		ChatMensaje m = new ChatMensaje();
		m.setConversacionId(conv.getId());
		m.setAutorTipo(autorTipo);
		m.setAutorId(autorId);
		m.setTexto(texto);
		m.setImagenDatos(datos);
		m.setImagenMime(mime);
		return mensajes.save(m);
	}

	private void push(Long tiendaId, ChatMensaje m) {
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
		messaging.convertAndSend("/topic/chat-cliente/" + slug, (Object) payload);
		// Sala por conversación: el CUSTOMER recibe solo su hilo en tiempo real.
		messaging.convertAndSend("/topic/chat/" + m.getConversacionId(), (Object) payload);
	}

	private ChatMensajeResponse toResponse(ChatMensaje m) {
		return new ChatMensajeResponse(m.getId(), m.getAutorTipo(), m.getAutorId(), m.getTexto(),
				m.getImagenDatos() != null, m.getImagenMime(), m.getCreadoEn());
	}
}
