package com.tienda.plataforma.venta.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record PedidoResponse(
		Long id,
		String numeroPedido,
		String estado,
		BigDecimal total,
		Instant realizadoEn,
		String emailContacto,
		String telefonoContacto,
		String notasCliente) {

	/** Compatibilidad con listados que no exponen fecha ni contacto. */
	public PedidoResponse(Long id, String numeroPedido, String estado, BigDecimal total) {
		this(id, numeroPedido, estado, total, null, null, null, null);
	}
}
