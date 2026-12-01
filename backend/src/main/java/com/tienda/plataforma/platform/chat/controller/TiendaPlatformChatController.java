package com.tienda.plataforma.platform.chat.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.platform.chat.dto.PlatformChatMensajeResponse;
import com.tienda.plataforma.platform.chat.service.PlatformChatService;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.TenantContext;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/tienda/platform-chat")
@Tag(name = "Tienda platform chat", description = "Chat del storeowner con el admin de plataforma")
public class TiendaPlatformChatController {

	private final PlatformChatService chat;

	public TiendaPlatformChatController(PlatformChatService chat) {
		this.chat = chat;
	}

	@GetMapping("/mensajes")
	@Operation(summary = "Mensajes de la conversación con la plataforma")
	public List<PlatformChatMensajeResponse> mensajes() {
		Long tiendaId = tiendaId();
		return chat.listarMensajesPorTienda(tiendaId).stream().map(m -> new PlatformChatMensajeResponse(
				m.getId(), m.getAutorTipo(), m.getAutorId(), m.getTexto(),
				m.getImagenDatos() != null, m.getImagenMime(), m.getCreadoEn())).toList();
	}

	@PostMapping("/mensajes")
	@Operation(summary = "Envía un mensaje del storeowner a la plataforma")
	public PlatformChatMensajeResponse enviar(@RequestBody PlatformChatService.EnviarPlatformMensajeRequest req) {
		Long tiendaId = tiendaId();
		var m = chat.enviarComoStoreownerPorTienda(tiendaId, req);
		return new PlatformChatMensajeResponse(m.getId(), m.getAutorTipo(), m.getAutorId(), m.getTexto(),
				m.getImagenDatos() != null, m.getImagenMime(), m.getCreadoEn());
	}

	@GetMapping("/mensajes/{id}/imagen")
	@Operation(summary = "Binario de la imagen de un mensaje")
	public ResponseEntity<byte[]> imagen(@PathVariable Long id) {
		tiendaId();
		byte[] datos = chat.imagenMensajeAdmin(id);
		String mime = chat.mimeImagenAdmin(id);
		if (datos == null) return ResponseEntity.notFound().build();
		return ResponseEntity.ok().header("Content-Type", mime == null ? "application/octet-stream" : mime).body(datos);
	}

	private Long tiendaId() {
		if (TenantContext.actual() == null) throw new NoAutorizadoException("sin tienda");
		return TenantContext.actual().getId();
	}
}