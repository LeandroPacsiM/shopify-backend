package com.tienda.plataforma.catalogo.dto;

public record ImagenResponse(Long id, String url, String textoAlt, Integer posicion, Long varianteId,
		Boolean esPortada, Long variantePublicadaId, Boolean portadaPublicada, String estado) {
}
