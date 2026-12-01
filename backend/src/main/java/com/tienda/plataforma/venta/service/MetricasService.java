package com.tienda.plataforma.venta.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.catalogo.repository.ProductoRepository;
import com.tienda.plataforma.catalogo.repository.ProductoVarianteRepository;
import com.tienda.plataforma.inventario.entity.ArticuloInventario;
import com.tienda.plataforma.inventario.entity.NivelInventario;
import com.tienda.plataforma.inventario.repository.ArticuloInventarioRepository;
import com.tienda.plataforma.inventario.repository.NivelInventarioRepository;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.venta.dto.MetricasResumenResponse;
import com.tienda.plataforma.venta.entity.Pedido;
import com.tienda.plataforma.venta.entity.PedidoItem;
import com.tienda.plataforma.venta.repository.PedidoItemRepository;
import com.tienda.plataforma.venta.repository.PedidoRepository;

/**
 * RF-MET-01 (Fase 1, Nivel 1): resumen para el dueño con datos reales.
 * Ventas = pedidos en PAGADO o posterior (PAGADO/EN_PREPARACION/ENVIADO/
 * ENTREGADO/REEMBOLSADO); PENDIENTE y CANCELADO no suman. Rango por
 * `realizadoEn`. Umbral de stock bajo: vendible ≤ 5.
 */
@Service
public class MetricasService {

	/** Estados que cuentan como venta (todo lo cobrado, aunque se haya reembolsado). */
	static final List<String> ESTADOS_VENTA = List.of(
			Pedido.PAGADO, Pedido.EN_PREPARACION, Pedido.ENVIADO, Pedido.ENTREGADO, Pedido.REEMBOLSADO);

	private static final int UMBRAL_STOCK_BAJO = 5;

	private final PedidoRepository pedidos;
	private final PedidoItemRepository pedidoItems;
	private final ClienteRepository clientes;
	private final ProductoRepository productos;
	private final ProductoVarianteRepository variantes;
	private final ArticuloInventarioRepository articulos;
	private final NivelInventarioRepository niveles;
	private final VisitaService visitas;

	public MetricasService(PedidoRepository pedidos, PedidoItemRepository pedidoItems,
			ClienteRepository clientes, ProductoRepository productos, ProductoVarianteRepository variantes,
			ArticuloInventarioRepository articulos, NivelInventarioRepository niveles,
			VisitaService visitas) {
		this.pedidos = pedidos;
		this.pedidoItems = pedidoItems;
		this.clientes = clientes;
		this.productos = productos;
		this.variantes = variantes;
		this.articulos = articulos;
		this.niveles = niveles;
		this.visitas = visitas;
	}

	@Transactional(readOnly = true)
	public MetricasResumenResponse resumen(Long tiendaId) {
		Instant ahora = Instant.now();
		Instant inicioHoy = ahora.truncatedTo(ChronoUnit.DAYS);
		Instant hace7d = ahora.minus(7, ChronoUnit.DAYS);
		Instant hace30d = ahora.minus(30, ChronoUnit.DAYS);

		List<Pedido> todos = pedidos.findByTiendaId(tiendaId);
		List<Pedido> ventas = todos.stream()
				.filter(p -> ESTADOS_VENTA.contains(p.getEstado()))
				.toList();

		BigDecimal ventasHoy = sumar(ventas, inicioHoy);
		BigDecimal ventas7d = sumar(ventas, hace7d);
		BigDecimal ventas30d = sumar(ventas, hace30d);

		long pedidosHoy = ventas.stream()
				.filter(p -> p.getRealizadoEn() != null && !p.getRealizadoEn().isBefore(inicioHoy))
				.count();

		Map<String, Long> porEstado = new LinkedHashMap<>();
		for (Pedido p : todos) {
			porEstado.merge(p.getEstado(), 1L, Long::sum);
		}

		long ventas30dN = ventas.stream()
				.filter(p -> p.getRealizadoEn() != null && !p.getRealizadoEn().isBefore(hace30d))
				.count();
		BigDecimal ticket = ventas30dN == 0 ? BigDecimal.ZERO
				: ventas30d.divide(BigDecimal.valueOf(ventas30dN), 2, RoundingMode.HALF_UP);

		var clientesTienda = clientes.findByTiendaId(tiendaId);
		long clientesNuevos = clientesTienda.stream()
				.filter(c -> c.getCreadoEn() != null && !c.getCreadoEn().isBefore(hace30d))
				.count();

		return new MetricasResumenResponse(ventasHoy, ventas7d, ventas30d, pedidosHoy, porEstado,
				ticket, clientesTienda.size(), clientesNuevos,
				topProductos(tiendaId), stockBajo(tiendaId),
				margenBruto30d(todos), margenPct30d(todos),
				igvCobrado30d(todos),
				ventasMesPrevio(todos), variacionVentasPct(todos),
				lineasSinCosto30d(tiendaId),
				visitas30d(tiendaId), conversion30d(tiendaId, todos),
				curvaDiaria(tiendaId, todos));
	}

	private BigDecimal sumar(List<Pedido> ventas, Instant desde) {
		return ventas.stream()
				.filter(p -> p.getRealizadoEn() != null && !p.getRealizadoEn().isBefore(desde))
				.map(Pedido::getTotal)
				.reduce(BigDecimal.ZERO, BigDecimal::add);
	}

	/** Top 5 productos por unidades vendidas (30 días, estados de venta). */
	private List<MetricasResumenResponse.TopProducto> topProductos(Long tiendaId) {
		Instant hace30d = Instant.now().minus(30, ChronoUnit.DAYS);
		Map<Long, long[]> porProducto = new LinkedHashMap<>();
		Map<Long, String> titulos = new LinkedHashMap<>();
		Map<Long, BigDecimal> ingresos = new LinkedHashMap<>();
		Map<Long, BigDecimal> margen = new LinkedHashMap<>();
		Map<Long, Long> conCosto = new LinkedHashMap<>();
		for (Pedido p : pedidos.findByTiendaId(tiendaId)) {
			if (!ESTADOS_VENTA.contains(p.getEstado()) || p.getRealizadoEn() == null
					|| p.getRealizadoEn().isBefore(hace30d)) {
				continue;
			}
			for (PedidoItem item : pedidoItems.findByPedidoId(p.getId())) {
				Long productoId = item.getVariante().getProducto().getId();
				porProducto.computeIfAbsent(productoId, k -> new long[1])[0] += item.getCantidad();
				titulos.putIfAbsent(productoId, item.getProductoTitulo());
				ingresos.merge(productoId, item.getPrecioTotal(), BigDecimal::add);
				if (item.getCostoUnitario() != null) {
					margen.merge(productoId,
							item.getPrecioUnitario().subtract(item.getCostoUnitario())
									.multiply(BigDecimal.valueOf(item.getCantidad())),
							BigDecimal::add);
					conCosto.merge(productoId, (long) item.getCantidad(), Long::sum);
				}
			}
		}
		return porProducto.entrySet().stream()
				.sorted((a, b) -> Long.compare(b.getValue()[0], a.getValue()[0]))
				.limit(5)
				.map(e -> {
					BigDecimal margenTotal = margen.get(e.getKey());
					Long unids = conCosto.get(e.getKey());
					BigDecimal margenUnitario = (margenTotal == null || unids == null || unids == 0)
							? null
							: margenTotal.divide(BigDecimal.valueOf(unids), 2, RoundingMode.HALF_UP);
					return new MetricasResumenResponse.TopProducto(e.getKey(),
							titulos.getOrDefault(e.getKey(), "Producto"),
							e.getValue()[0],
							ingresos.getOrDefault(e.getKey(), BigDecimal.ZERO),
							margenUnitario);
				})
				.toList();
	}

	/** Margen bruto 30d: sum((precio − costo) × cantidad), solo líneas con costo. */
	private BigDecimal margenBruto30d(List<Pedido> todos) {
		Instant hace30d = Instant.now().minus(30, ChronoUnit.DAYS);
		return margenDe(todos, hace30d, null);
	}

	private BigDecimal margenDe(List<Pedido> todos, Instant desde, Instant hasta) {
		BigDecimal margen = BigDecimal.ZERO;
		for (Pedido p : todos) {
			if (!ESTADOS_VENTA.contains(p.getEstado()) || p.getRealizadoEn() == null
					|| (desde != null && p.getRealizadoEn().isBefore(desde))
					|| (hasta != null && !p.getRealizadoEn().isBefore(hasta))) {
				continue;
			}
			for (PedidoItem item : pedidoItems.findByPedidoId(p.getId())) {
				if (item.getCostoUnitario() == null) {
					continue;
				}
				margen = margen.add(item.getPrecioUnitario().subtract(item.getCostoUnitario())
						.multiply(BigDecimal.valueOf(item.getCantidad())));
			}
		}
		return margen;
	}

	/** Margen como % de los ingresos con costo conocido (null si no hay base). */
	private BigDecimal margenPct30d(List<Pedido> todos) {
		Instant hace30d = Instant.now().minus(30, ChronoUnit.DAYS);
		BigDecimal ingresos = BigDecimal.ZERO;
		for (Pedido p : todos) {
			if (!ESTADOS_VENTA.contains(p.getEstado()) || p.getRealizadoEn() == null
					|| p.getRealizadoEn().isBefore(hace30d)) {
				continue;
			}
			for (PedidoItem item : pedidoItems.findByPedidoId(p.getId())) {
				if (item.getCostoUnitario() == null) {
					continue;
				}
				ingresos = ingresos.add(item.getPrecioTotal());
			}
		}
		if (ingresos.signum() == 0) {
			return null;
		}
		return margenBruto30d(todos).multiply(BigDecimal.valueOf(100))
				.divide(ingresos, 1, RoundingMode.HALF_UP);
	}

	/** IGV cobrado 30d: suma de impuestoTotal de las ventas. */
	private BigDecimal igvCobrado30d(List<Pedido> todos) {
		Instant hace30d = Instant.now().minus(30, ChronoUnit.DAYS);
		return todos.stream()
				.filter(p -> ESTADOS_VENTA.contains(p.getEstado())
						&& p.getRealizadoEn() != null && !p.getRealizadoEn().isBefore(hace30d))
				.map(Pedido::getImpuestoTotal)
				.reduce(BigDecimal.ZERO, BigDecimal::add);
	}

	/** Ventas del mes calendario anterior (estados de venta). */
	private BigDecimal ventasMesPrevio(List<Pedido> todos) {
		// Mes previo = [1er día del mes pasado, 1er día de este mes).
		java.time.LocalDate hoy = java.time.LocalDate.now(java.time.ZoneOffset.UTC);
		java.time.LocalDate primeroEsteMes = hoy.withDayOfMonth(1);
		java.time.LocalDate primeroMesPasado = primeroEsteMes.minusMonths(1);
		Instant desde = primeroMesPasado.atStartOfDay(java.time.ZoneOffset.UTC).toInstant();
		Instant hasta = primeroEsteMes.atStartOfDay(java.time.ZoneOffset.UTC).toInstant();
		return todos.stream()
				.filter(p -> ESTADOS_VENTA.contains(p.getEstado())
						&& p.getRealizadoEn() != null
						&& !p.getRealizadoEn().isBefore(desde)
						&& p.getRealizadoEn().isBefore(hasta))
				.map(Pedido::getTotal)
				.reduce(BigDecimal.ZERO, BigDecimal::add);
	}

	/** Variación % vs mes anterior (null si el previo fue 0). */
	private BigDecimal variacionVentasPct(List<Pedido> todos) {
		BigDecimal previo = ventasMesPrevio(todos);
		if (previo.signum() == 0) {
			return null;
		}
		java.time.LocalDate hoy = java.time.LocalDate.now(java.time.ZoneOffset.UTC);
		Instant desde = hoy.withDayOfMonth(1).atStartOfDay(java.time.ZoneOffset.UTC).toInstant();
		BigDecimal actual = todos.stream()
				.filter(p -> ESTADOS_VENTA.contains(p.getEstado())
						&& p.getRealizadoEn() != null && !p.getRealizadoEn().isBefore(desde))
				.map(Pedido::getTotal)
				.reduce(BigDecimal.ZERO, BigDecimal::add);
		return actual.subtract(previo).multiply(BigDecimal.valueOf(100))
				.divide(previo.abs(), 1, RoundingMode.HALF_UP);
	}

	/** Líneas vendidas 30d sin costo (piden definir costo para margen exacto). */
	private long lineasSinCosto30d(Long tiendaId) {
		Instant hace30d = Instant.now().minus(30, ChronoUnit.DAYS);
		long lineas = 0;
		for (Pedido p : pedidos.findByTiendaId(tiendaId)) {
			if (!ESTADOS_VENTA.contains(p.getEstado()) || p.getRealizadoEn() == null
					|| p.getRealizadoEn().isBefore(hace30d)) {
				continue;
			}
			lineas += pedidoItems.findByPedidoId(p.getId()).stream()
					.filter(i -> i.getCostoUnitario() == null)
					.count();
		}
		return lineas;
	}

	/** Visitas 30d (tracking propio, Fase 3). */
	private long visitas30d(Long tiendaId) {
		java.time.LocalDate hoy = java.time.LocalDate.now(java.time.ZoneOffset.UTC);
		return visitas.totalEntre(tiendaId, hoy.minusDays(29), hoy);
	}

	/** Conversión 30d = pedidos de venta / visitas (null sin visitas). */
	private BigDecimal conversion30d(Long tiendaId, List<Pedido> todos) {
		long totalVisitas = visitas30d(tiendaId);
		if (totalVisitas == 0) {
			return null;
		}
		Instant hace30d = Instant.now().minus(30, ChronoUnit.DAYS);
		long pedidosVenta = todos.stream()
				.filter(p -> ESTADOS_VENTA.contains(p.getEstado())
						&& p.getRealizadoEn() != null && !p.getRealizadoEn().isBefore(hace30d))
				.count();
		return BigDecimal.valueOf(pedidosVenta).multiply(BigDecimal.valueOf(100))
				.divide(BigDecimal.valueOf(totalVisitas), 2, RoundingMode.HALF_UP);
	}

	/** Curva diaria 30d: visitas + ventas + pedidos por día (días sin datos = 0). */
	private List<MetricasResumenResponse.PuntoCurva> curvaDiaria(Long tiendaId, List<Pedido> todos) {
		java.time.LocalDate hoy = java.time.LocalDate.now(java.time.ZoneOffset.UTC);
		java.time.LocalDate desde = hoy.minusDays(29);
		Map<java.time.LocalDate, Long> visitasDia = visitas.porDia(tiendaId, desde, hoy);
		Map<java.time.LocalDate, BigDecimal> ventasDia = new java.util.TreeMap<>();
		Map<java.time.LocalDate, Long> pedidosDia = new java.util.TreeMap<>();
		for (Pedido p : todos) {
			if (!ESTADOS_VENTA.contains(p.getEstado()) || p.getRealizadoEn() == null) {
				continue;
			}
			java.time.LocalDate dia = p.getRealizadoEn().atZone(java.time.ZoneOffset.UTC).toLocalDate();
			if (dia.isBefore(desde) || dia.isAfter(hoy)) {
				continue;
			}
			ventasDia.merge(dia, p.getTotal(), BigDecimal::add);
			pedidosDia.merge(dia, 1L, Long::sum);
		}
		return visitasDia.entrySet().stream()
				.map(e -> new MetricasResumenResponse.PuntoCurva(e.getKey().toString(), e.getValue(),
						ventasDia.getOrDefault(e.getKey(), BigDecimal.ZERO),
						pedidosDia.getOrDefault(e.getKey(), 0L)))
				.toList();
	}

	/** Variantes controladas con vendible ≤ 5 (ordenadas de menor a mayor). */
	private List<MetricasResumenResponse.AlertaStock> stockBajo(Long tiendaId) {
		List<MetricasResumenResponse.AlertaStock> alertas = new ArrayList<>();
		for (var producto : productos.findByTiendaIdAndEstado(tiendaId,
				com.tienda.plataforma.catalogo.entity.Producto.ACTIVO)) {
			for (var variante : variantes.findByProductoId(producto.getId())) {
				if (!"PUBLICADO".equals(variante.getEstado())
						|| !Boolean.TRUE.equals(variante.getActivoPublicado())) {
					continue;
				}
				ArticuloInventario articulo = articulos.findByVarianteId(variante.getId()).orElse(null);
				if (articulo != null && !Boolean.TRUE.equals(articulo.getControlaStock())) {
					continue; // opt-out explícito: nunca se agota
				}
				// Sin ficha = nunca abastecida → vendible 0 (agotada, alerta máxima).
				int vendible = articulo == null ? 0
						: niveles.findByArticuloId(articulo.getId()).stream()
								.mapToInt(NivelInventario::vendible)
								.sum();
				if (vendible <= UMBRAL_STOCK_BAJO) {
					alertas.add(new MetricasResumenResponse.AlertaStock(variante.getId(), variante.skuVigente(),
							producto.getTituloPublicado(), Math.max(vendible, 0)));
				}
			}
		}
		alertas.sort((a, b) -> Integer.compare(a.vendible(), b.vendible()));
		return alertas;
	}
}
