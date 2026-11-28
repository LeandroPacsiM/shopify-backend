package com.tienda.plataforma.catalogo.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.PositiveOrZero;

/** Edición parcial de variante (Nivel 2: incluye costo para margen).
 * Todo opcional; lo ausente no cambia. Precio y costo jamás negativos. */
public record EditarVarianteRequest(
		String sku,
		@DecimalMin("0.00") BigDecimal precio,
		BigDecimal precioComparativo,
		@PositiveOrZero BigDecimal costo,
		Boolean activo) {
}
