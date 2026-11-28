package com.tienda.plataforma.chat.dto;

import java.time.Instant;

public record ChatConversacionResponse(Long id, Long tiendaId, Long clienteId, String clienteNombre,
		String clienteEmail, String ultimoMensaje, int noLeidos, Instant actualizadoEn) {
}
