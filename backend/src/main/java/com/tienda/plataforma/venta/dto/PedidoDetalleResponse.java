package com.tienda.plataforma.venta.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Detalle de un pedido propio para la cuenta del CUSTOMER (RF-STORE-02).
 * Titularidad validada en controller: pedido del cliente autenticado y de
 * la tienda del slug (cross-tenant → 404, igual que el resto de la cuenta). */
public record PedidoDetalleResponse(
		Long id,
		String numeroPedido,
		String estado,
		Instant realizadoEn,
		BigDecimal subtotal,
		BigDecimal descuentoTotal,
		BigDecimal impuestoTotal,
		BigDecimal envioTotal,
		BigDecimal total,
		String emailContacto,
		String telefonoContacto,
		String notasCliente,
		List<Item> items,
		DireccionEnvio direccionEnvio) {

	public record Item(
			String productoTitulo,
			String varianteTitulo,
			String sku,
			Integer cantidad,
			BigDecimal precioUnitario,
			BigDecimal precioTotal) {
	}

	public record DireccionEnvio(
			String linea1,
			String linea2,
			String ciudad,
			String departamento,
			String codigoPostal,
			String pais) {
	}
}
