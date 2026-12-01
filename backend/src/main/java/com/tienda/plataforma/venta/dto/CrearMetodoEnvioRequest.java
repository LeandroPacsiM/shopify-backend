package com.tienda.plataforma.venta.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CrearMetodoEnvioRequest(
		@NotBlank @Size(max = 100) String nombre,
		@Size(max = 255) String descripcion,
		@NotNull @DecimalMin("0.00") BigDecimal precio) {
}
