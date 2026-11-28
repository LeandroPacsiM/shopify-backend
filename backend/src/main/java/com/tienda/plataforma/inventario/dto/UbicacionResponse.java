package com.tienda.plataforma.inventario.dto;

public record UbicacionResponse(Long id, String nombre, String direccion, String ciudad,
		String pais, Boolean activo) {
}
