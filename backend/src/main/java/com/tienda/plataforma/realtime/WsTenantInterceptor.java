package com.tienda.plataforma.realtime;

import java.util.List;
import java.util.Map;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import com.tienda.plataforma.chat.repository.ChatConversacionRepository;
import com.tienda.plataforma.shared.security.ClientePrincipal;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/**
 * Autoriza cada SUBSCRIBE por sala. El actor viene del CONNECT autenticado
 * (WsAuthInterceptor) y puede ser:
 * - STAFF: principal `Long` usuarioId (+ roles) — fallback a atributos de sesión.
 * - CUSTOMER: principal `ClientePrincipal` (clienteId + tiendaId del claim).
 *
 * Salas:
 * - /topic/tienda/{id}: solo owner/staff miembro; admin NUNCA (RF-TENANT-03).
 * - /topic/chat-cliente/{slug}: owner/staff de esa tienda (lista + hilo activo);
 *   admin NUNCA; customer NUNCA (su sala es la por conversación).
 * - /topic/chat/{conversacionId}: owner/staff de la tienda del hilo o el
 *   CUSTOMER dueño de la conversación; admin NUNCA.
 * - /topic/platform-chat/{slug} y /topic/platform-chat: admin (y owner/staff
 *   en la suya, ver regla).
 * Cualquier otro destino se descarta.
 */
@Component
public class WsTenantInterceptor implements ChannelInterceptor {

	private final TiendaRepository tiendas;
	private final TiendaUsuarioRepository tiendaUsuarios;
	private final ChatConversacionRepository chatConversaciones;

	public WsTenantInterceptor(TiendaRepository tiendas, TiendaUsuarioRepository tiendaUsuarios,
			ChatConversacionRepository chatConversaciones) {
		this.tiendas = tiendas;
		this.tiendaUsuarios = tiendaUsuarios;
		this.chatConversaciones = chatConversaciones;
	}

	@Override
	@SuppressWarnings("unchecked")
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		StompHeaderAccessor header = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
		if (header == null || header.getCommand() != StompCommand.SUBSCRIBE) {
			return message;
		}
		String destino = header.getDestination();
		if (destino == null) {
			return null;
		}

		// Actor del CONNECT: staff (Long) o customer (ClientePrincipal).
		Long usuarioId = null;
		boolean admin = false;
		ClientePrincipal cliente = null;
		if (header.getUser() instanceof Authentication auth) {
			if (auth.getPrincipal() instanceof Long id) {
				usuarioId = id;
				admin = auth.getAuthorities().stream()
						.anyMatch(a -> "ROLE_admin".equals(a.getAuthority()));
			} else if (auth.getPrincipal() instanceof ClientePrincipal p) {
				cliente = p;
			}
		}
		if (cliente == null) {
			// Fallback staff: atributos de sesión fijados en el CONNECT.
			Map<String, Object> sesion = header.getSessionAttributes();
			if (sesion != null && sesion.get("usuarioId") instanceof Long id) {
				usuarioId = id;
				List<String> roles = (List<String>) sesion.get("roles");
				admin = roles != null && roles.contains("admin");
			}
		}
		if (usuarioId == null && cliente == null) {
			return null;
		}

		// Salas internas de una tienda: solo owner/staff miembro; admin nunca.
		if (destino.startsWith("/topic/tienda/")) {
			if (admin || cliente != null) {
				return null;
			}
			Long tiendaId = numero(destino.substring("/topic/tienda/".length()));
			return tiendaId != null && esMiembro(tiendaId, usuarioId) ? message : null;
		}

		// Chat cliente <-> tienda (sala de tienda: lista + hilo activo del
		// panel). Solo owner/staff de esa tienda; admin y customer nunca.
		if (destino.startsWith("/topic/chat-cliente/")) {
			if (admin || cliente != null) {
				return null;
			}
			Long tiendaId = porSlug(destino.substring("/topic/chat-cliente/".length()));
			return tiendaId != null && esMiembro(tiendaId, usuarioId) ? message : null;
		}

		// Sala por conversación: el CUSTOMER dueño recibe solo su hilo; el
		// staff de la tienda también; admin nunca.
		if (destino.startsWith("/topic/chat/")) {
			if (admin) {
				return null;
			}
			Long conversacionId = numero(destino.substring("/topic/chat/".length()));
			if (conversacionId == null) {
				return null;
			}
			var conversacion = chatConversaciones.findById(conversacionId).orElse(null);
			if (conversacion == null) {
				return null;
			}
			if (cliente != null) {
				return cliente.tiendaId().equals(conversacion.getTiendaId())
						&& cliente.clienteId().equals(conversacion.getClienteId()) ? message : null;
			}
			return esMiembro(conversacion.getTiendaId(), usuarioId) ? message : null;
		}

		// Sala global del admin: solo admin; refresca la lista de conversaciones.
		if (destino.equals("/topic/platform-chat")) {
			return admin ? message : null;
		}

		// Chat tienda <-> plataforma: admin en cualquier tienda; owner/staff solo la suya.
		if (destino.startsWith("/topic/platform-chat/")) {
			if (admin) {
				return message;
			}
			Long tiendaId = porSlug(destino.substring("/topic/platform-chat/".length()));
			return tiendaId != null && esMiembro(tiendaId, usuarioId) ? message : null;
		}

		return null;
	}

	private Long numero(String valor) {
		try {
			return Long.valueOf(valor);
		} catch (NumberFormatException e) {
			return null;
		}
	}

	private Long porSlug(String slug) {
		return tiendas.findBySlug(slug).map(t -> t.getId()).orElse(null);
	}

	private boolean esMiembro(Long tiendaId, Long usuarioId) {
		return tiendaUsuarios.findByTiendaIdAndUsuarioId(tiendaId, usuarioId).isPresent();
	}
}
