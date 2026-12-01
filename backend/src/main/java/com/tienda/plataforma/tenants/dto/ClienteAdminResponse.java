package com.tienda.plataforma.tenants.dto;

import java.time.Instant;

/** Ficha admin de un CUSTOMER: nunca incluye el hash de contraseña. */
public record ClienteAdminResponse(Long id, String email, String nombre, String apellido,
		String telefono, Boolean aceptaMarketing, Instant creadoEn, long pedidos) {
}
