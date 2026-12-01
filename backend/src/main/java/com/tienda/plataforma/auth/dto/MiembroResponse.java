package com.tienda.plataforma.auth.dto;

/** Miembro del equipo: el 2FA se muestra (el secreto, nunca). */
public record MiembroResponse(Long usuarioId, String email, String rol, String nombre,
		Boolean totpHabilitado) {
}
