package com.tienda.plataforma.chat.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.chat.dto.ChatConversacionResponse;
import com.tienda.plataforma.chat.dto.ChatMensajeResponse;
import com.tienda.plataforma.chat.dto.EnviarMensajeRequest;
import com.tienda.plataforma.chat.service.ChatService;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.TenantContext;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/tienda/chat")
@Tag(name = "Tienda chat", description = "Chat con clientes del storefront")
public class AdminChatController {

	private final ChatService chat;

	public AdminChatController(ChatService chat) {
		this.chat = chat;
	}

	@GetMapping("/conversaciones")
	@Operation(summary = "Lista las conversaciones con clientes")
	public List<ChatConversacionResponse> conversaciones() {
		return chat.listarConversaciones(tiendaId());
	}

	@GetMapping("/conversaciones/{id}/mensajes")
	@Operation(summary = "Mensajes de una conversación")
	public List<ChatMensajeResponse> mensajes(@PathVariable Long id) {
		return chat.listarMensajes(tiendaId(), id);
	}

	@PostMapping("/conversaciones/{id}/mensajes")
	@Operation(summary = "Envía un mensaje del admin")
	public ChatMensajeResponse enviar(@PathVariable Long id, @RequestBody EnviarMensajeRequest req) {
		return chat.enviarComoAdmin(tiendaId(), id, actorId(), req);
	}

	@GetMapping("/mensajes/{id}/imagen")
	@Operation(summary = "Binario de la imagen de un mensaje")
	public ResponseEntity<byte[]> imagen(@PathVariable Long id) {
		byte[] datos = chat.imagenMensaje(tiendaId(), id);
		String mime = chat.mimeImagen(tiendaId(), id);
		if (datos == null) {
			return ResponseEntity.notFound().build();
		}
		return ResponseEntity.ok()
				.header("Content-Type", mime == null ? "application/octet-stream" : mime)
				.body(datos);
	}

	@PostMapping("/conversaciones/{id}/leer")
	@Operation(summary = "Marca como leídos los mensajes del cliente")
	public void leer(@PathVariable Long id) {
		chat.marcarLeidos(tiendaId(), id, "admin");
	}

	private Long tiendaId() {
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		return TenantContext.actual().getId();
	}

	private Long actorId() {
		var auth = SecurityContextHolder.getContext().getAuthentication();
		Object p = auth == null ? null : auth.getPrincipal();
		if (p instanceof Long l) return l;
		throw new NoAutorizadoException("sin autenticación");
	}
}
