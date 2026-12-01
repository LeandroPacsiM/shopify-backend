package com.tienda.plataforma.venta.dto;

import java.math.BigDecimal;

public record MetodoEnvioResponse(Long id, String nombre, String descripcion, BigDecimal precio) {
}
