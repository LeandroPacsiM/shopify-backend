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

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/ops/chat")
@Tag(name = "Ops chat", description = "Chat entre admin de plataforma y storeowners")
public class PlatformChatController {

	private final PlatformChatService chat;

	public PlatformChatController(PlatformChatService chat) {
		this.chat = chat;
	}

	@GetMapping("/conversaciones")
	@Operation(summary = "Lista conversaciones con storeowners")
	public List<PlatformChatService.ConversacionResumen> conversaciones() {
		admin();
		return chat.listarConversaciones();
	}

	@GetMapping("/conversaciones/{id}/mensajes")
	@Operation(summary = "Mensajes de una conversación")
	public List<PlatformChatMensajeResponse> mensajes(@PathVariable Long id) {
		admin();
		return chat.listarMensajes(null, id).stream().map(m -> new PlatformChatMensajeResponse(
				m.getId(), m.getAutorTipo(), m.getAutorId(), m.getTexto(),
				m.getImagenDatos() != null, m.getImagenMime(), m.getCreadoEn())).toList();
	}

	@PostMapping("/conversaciones/{tiendaId}/storeowner/{usuarioId}/mensajes")
	@Operation(summary = "Envía un mensaje del admin de plataforma")
	public PlatformChatMensajeResponse enviar(@PathVariable Long tiendaId, @PathVariable Long usuarioId,
			@RequestBody PlatformChatService.EnviarPlatformMensajeRequest req) {
		Long adminId = admin();
		// find or create conversation
		var conv = chat.obtenerOCrear(tiendaId, usuarioId);
		var m = chat.enviarComoAdmin(tiendaId, conv.getId(), adminId, req);
		return new PlatformChatMensajeResponse(m.getId(), m.getAutorTipo(), m.getAutorId(), m.getTexto(),
				m.getImagenDatos() != null, m.getImagenMime(), m.getCreadoEn());
	}

	@GetMapping("/mensajes/{id}/imagen")
	@Operation(summary = "Binario de la imagen de un mensaje")
	public ResponseEntity<byte[]> imagen(@PathVariable Long id) {
		admin();
		// need tiendaId for auth; look up via message->conversation
		// We'll allow admin to fetch any platform chat image
		byte[] datos = null;
		String mime = null;
		// find conversation via repository? Use service helper
		// Simpler: iterate? Instead, add a service method by mensajeId.
		datos = chat.imagenMensajeAdmin(id);
		mime = chat.mimeImagenAdmin(id);
		if (datos == null) {
			return ResponseEntity.notFound().build();
		}
		return ResponseEntity.ok().header("Content-Type", mime == null ? "application/octet-stream" : mime).body(datos);
	}

	@PostMapping("/conversaciones/{id}/leer")
	@Operation(summary = "Marca como leídos los mensajes del storeowner")
	public void leer(@PathVariable Long id) {
		admin();
		chat.marcarLeidos(id, "platform_admin");
	}

	private Long admin() {
		var auth = SecurityContextHolder.getContext().getAuthentication();
		Object p = auth == null ? null : auth.getPrincipal();
		boolean es = auth != null && p instanceof Long
				&& auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_admin"));
		if (!es) throw new NoAutorizadoException("sin admin");
		return (Long) p;
	}
}