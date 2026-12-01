package com.tienda.plataforma.platform.chat.dto;

import java.time.Instant;

public record PlatformChatMensajeResponse(Long id, String autorTipo, Long autorId, String texto,
		boolean tieneImagen, String imagenMime, Instant creadoEn) {
}