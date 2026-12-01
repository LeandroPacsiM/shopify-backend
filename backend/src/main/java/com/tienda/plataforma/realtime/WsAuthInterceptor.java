package com.tienda.plataforma.realtime;

import java.util.List;
import java.util.Map;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import com.auth0.jwt.interfaces.DecodedJWT;
import com.tienda.plataforma.shared.security.ClientePrincipal;
import com.tienda.plataforma.shared.security.JwtService;

/**
 * Autentica el frame STOMP CONNECT con el header nativo `Authorization`.
 * El WebSocket nativo del navegador no permite headers HTTP en el handshake,
 * así que el JWT viaja en el propio frame (connectHeaders del cliente) y no
 * en la URL.
 *
 * Acepta ambos mundos (nunca intercambiables, ADR-016):
 * - STAFF (`tienda-admin`): principal `Long` usuarioId + roles.
 * - CUSTOMER (`tienda-storefront`): principal `ClientePrincipal` (clienteId
 *   + tiendaId del claim firmado); solo entra a salas de SU conversación.
 */
@Component
public class WsAuthInterceptor implements ChannelInterceptor {

	private final JwtService jwtService;

	public WsAuthInterceptor(JwtService jwtService) {
		this.jwtService = jwtService;
	}

	@Override
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		StompHeaderAccessor header = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
		if (header == null || header.getCommand() != StompCommand.CONNECT) {
			return message;
		}
		String token = token(header);
		if (token == null) {
			return null;
		}
		if (conectarStaff(header, token)) {
			return message;
		}
		return conectarCliente(header, token) ? message : null;
	}

	private boolean conectarStaff(StompHeaderAccessor header, String token) {
		try {
			DecodedJWT jwt = jwtService.verificarStaff(token);
			Long usuarioId = Long.valueOf(jwt.getSubject());
			List<String> roles = jwt.getClaim("roles").asList(String.class);
			if (roles == null) {
				roles = List.of();
			}
			var authentication = new UsernamePasswordAuthenticationToken(usuarioId, null,
					roles.stream().map(r -> new SimpleGrantedAuthority("ROLE_" + r)).toList());
			header.setUser(authentication);
			Map<String, Object> sesion = header.getSessionAttributes();
			if (sesion != null) {
				sesion.put("usuarioId", usuarioId);
				sesion.put("roles", roles);
			}
			return true;
		} catch (Exception e) {
			return false;
		}
	}

	private boolean conectarCliente(StompHeaderAccessor header, String token) {
		try {
			DecodedJWT jwt = jwtService.verificarCliente(token);
			String sujeto = jwt.getSubject();
			long clienteId = Long.parseLong(sujeto.substring("cliente:".length()));
			Long tiendaId = jwt.getClaim("tienda_id").asLong();
			if (tiendaId == null) {
				return false;
			}
			var authentication = new UsernamePasswordAuthenticationToken(
					new ClientePrincipal(clienteId, tiendaId), null,
					List.of(new SimpleGrantedAuthority("ROLE_cliente")));
			header.setUser(authentication);
			return true;
		} catch (Exception e) {
			return false;
		}
	}

	private String token(StompHeaderAccessor header) {
		String auth = header.getFirstNativeHeader("Authorization");
		if (auth != null && auth.startsWith("Bearer ")) {
			return auth.substring(7);
		}
		String token = header.getFirstNativeHeader("token");
		return token == null || token.isBlank() ? null : token;
	}
}
