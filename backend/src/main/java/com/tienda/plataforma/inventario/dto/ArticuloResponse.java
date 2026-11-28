package com.tienda.plataforma.inventario.dto;

public record ArticuloResponse(Long id, Long varianteId, Boolean controlaStock,
		Boolean requiereEnvio) {
}
