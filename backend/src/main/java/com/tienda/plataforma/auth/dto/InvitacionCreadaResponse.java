package com.tienda.plataforma.auth.dto;

/** Creación de invitación. El `token` se muestra una sola vez (va en el correo). */
public record InvitacionCreadaResponse(Long id, String email, String estado, String token,
		String aceptarUrl) {
}
