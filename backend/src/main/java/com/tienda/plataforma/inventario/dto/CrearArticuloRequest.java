package com.tienda.plataforma.inventario.dto;

import jakarta.validation.constraints.NotNull;

/** Ficha de inventario inicial de una variante (crear producto estilo Shopify:
 * "Inventario con seguimiento" apagado nace sin control de stock). */
public record CrearArticuloRequest(
		@NotNull Long varianteId,
		Boolean controlaStock,
		Boolean requiereEnvio) {
}
