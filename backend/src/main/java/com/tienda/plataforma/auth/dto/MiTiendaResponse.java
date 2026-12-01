package com.tienda.plataforma.auth.dto;

public record MiTiendaResponse(Long id, String nombre, String slug, Boolean activa, String rolTienda,
		String colorPrincipal) {
}
