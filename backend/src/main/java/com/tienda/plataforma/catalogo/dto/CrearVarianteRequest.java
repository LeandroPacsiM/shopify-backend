package com.tienda.plataforma.catalogo.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record CrearVarianteRequest(
		String sku,
		@NotNull @DecimalMin("0.00") BigDecimal precio,
		BigDecimal precioComparativo,
		/** Costo opcional para margen (Nivel 2); jamás negativo. */
		@PositiveOrZero BigDecimal costo,
		Integer pesoGramos) {
}
