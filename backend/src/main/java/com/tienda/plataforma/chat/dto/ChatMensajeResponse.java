package com.tienda.plataforma.chat.dto;

import java.time.Instant;

public record ChatMensajeResponse(Long id, String autorTipo, Long autorId, String texto,
		boolean tieneImagen, String imagenMime, Instant creadoEn) {
}
