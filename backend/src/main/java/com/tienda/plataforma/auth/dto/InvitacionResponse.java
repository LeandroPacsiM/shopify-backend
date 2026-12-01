package com.tienda.plataforma.auth.dto;

import java.time.Instant;

public record InvitacionResponse(Long id, Long tiendaId, String tiendaSlug, String tiendaNombre,
		String email, String estado, Instant creadoEn, String creadaPorEmail) {
}
