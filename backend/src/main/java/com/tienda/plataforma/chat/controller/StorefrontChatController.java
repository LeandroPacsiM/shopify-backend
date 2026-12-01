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

import com.tienda.plataforma.chat.dto.ChatMensajeResponse;
import com.tienda.plataforma.chat.dto.EnviarMensajeRequest;
import com.tienda.plataforma.chat.service.ChatService;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.ClientePrincipal;
import com.tienda.plataforma.shared.security.TenantContext;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/storefront/{slug}/chat")
@Tag(name = "Storefront chat", description = "Chat cliente-admin")
public class StorefrontChatController {

	private final ChatService chat;

	public StorefrontChatController(ChatService chat) {
		this.chat = chat;
	}

	@GetMapping("/mensajes")
	@Operation(summary = "Mensajes de la conversación del cliente")
	public List<ChatMensajeResponse> mensajes() {
		ClientePrincipal cp = cliente();
		return chat.listarMensajes(cp.tiendaId(), chat.obtenerOCrear(cp.tiendaId(), cp.clienteId()).getId());
	}

	@GetMapping("/conversacion")
	@Operation(summary = "Id de la conversación del cliente (para suscribirse por WS)")
	public java.util.Map<String, Long> conversacion() {
		ClientePrincipal cp = cliente();
		return java.util.Map.of("id", chat.obtenerOCrear(cp.tiendaId(), cp.clienteId()).getId());
	}

	@PostMapping("/mensajes")
	@Operation(summary = "Envía un mensaje (texto y/o imagen) del cliente")
	public ChatMensajeResponse enviar(@RequestBody EnviarMensajeRequest req) {
		ClientePrincipal cp = cliente();
		return chat.enviarComoCliente(cp.tiendaId(), cp.clienteId(), req);
	}

	@GetMapping("/mensajes/{id}/imagen")
	@Operation(summary = "Binario de la imagen de un mensaje")
	public ResponseEntity<byte[]> imagen(@PathVariable Long id) {
		ClientePrincipal cp = cliente();
		byte[] datos = chat.imagenMensaje(cp.tiendaId(), id);
		String mime = chat.mimeImagen(cp.tiendaId(), id);
		if (datos == null) {
			return ResponseEntity.notFound().build();
		}
		return ResponseEntity.ok()
				.header("Content-Type", mime == null ? "application/octet-stream" : mime)
				.body(datos);
	}

	private ClientePrincipal cliente() {
		var auth = SecurityContextHolder.getContext().getAuthentication();
		Object p = auth == null ? null : auth.getPrincipal();
		if (p instanceof ClientePrincipal cp) return cp;
		throw new NoAutorizadoException("sin cliente");
	}
}
