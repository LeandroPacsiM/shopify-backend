package com.tienda.plataforma.venta.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Resumen para el dueño de tienda (RF-MET-01).
 * Nivel 1: ventas, pedidos, clientes, top e stock (datos siempre reales).
 * Nivel 2 (Fase 2, V32): margen bruto con snapshot de costo, IGV cobrado
 * y comparativa con el mes anterior. Sin `costo` en una línea, esa venta
 * no cuenta margen (nunca se finge). */
public record MetricasResumenResponse(
		BigDecimal ventasHoy,
		BigDecimal ventas7d,
		BigDecimal ventas30d,
		long pedidosHoy,
		Map<String, Long> pedidosPorEstado,
		BigDecimal ticketPromedio30d,
		long clientesTotal,
		long clientesNuevos30d,
		List<TopProducto> topProductos,
		List<AlertaStock> stockBajo,
		// ---- Nivel 2 ----
		BigDecimal margenBruto30d,
		BigDecimal margenPorcentaje30d,
		BigDecimal igvCobrado30d,
		BigDecimal ventasMesAnterior,
		BigDecimal variacionVentasPct,
		long lineasSinCosto30d,
		// ---- Nivel 3 (Fase 3, tracking propio) ----
		long visitas30d,
		BigDecimal conversion30d,
		List<PuntoCurva> curvaDiaria) {

	public record PuntoCurva(
			String fecha,
			long visitas,
			BigDecimal ventas,
			long pedidos) {
	}

	public record TopProducto(
			Long productoId,
			String titulo,
			long unidades,
			BigDecimal ingresos,
			/** Margen unitario promedio (null si ninguna línea trae costo). */
			BigDecimal margenUnitario) {
	}

	public record AlertaStock(
			Long varianteId,
			String sku,
			String productoTitulo,
			int vendible) {
	}
}
