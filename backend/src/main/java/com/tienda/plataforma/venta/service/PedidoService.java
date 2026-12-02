package com.tienda.plataforma.venta.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.inventario.entity.ArticuloInventario;
import com.tienda.plataforma.inventario.entity.MovimientoInventario;
import com.tienda.plataforma.inventario.entity.NivelInventario;
import com.tienda.plataforma.inventario.repository.ArticuloInventarioRepository;
import com.tienda.plataforma.inventario.repository.MovimientoInventarioRepository;
import com.tienda.plataforma.inventario.repository.NivelInventarioRepository;
import com.tienda.plataforma.pagos.service.PagoService;
import com.tienda.plataforma.platform.facturacion.service.FacturacionService;
import com.tienda.plataforma.realtime.NotificacionService;
import com.tienda.plataforma.shared.exception.ConflictoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.venta.dto.CheckoutResponse;
import com.tienda.plataforma.venta.dto.CrearCheckoutRequest;
import com.tienda.plataforma.venta.dto.PedidoResponse;
import com.tienda.plataforma.venta.entity.Carrito;
import com.tienda.plataforma.venta.entity.CarritoItem;
import com.tienda.plataforma.venta.entity.CheckoutSesion;
import com.tienda.plataforma.venta.entity.Descuento;
import com.tienda.plataforma.venta.entity.HistorialEstadoPedido;
import com.tienda.plataforma.venta.entity.Pedido;
import com.tienda.plataforma.venta.entity.PedidoDescuento;
import com.tienda.plataforma.venta.entity.PedidoDireccion;
import com.tienda.plataforma.venta.entity.PedidoImpuesto;
import com.tienda.plataforma.venta.entity.PedidoItem;
import com.tienda.plataforma.venta.entity.TasaImpuesto;
import com.tienda.plataforma.venta.repository.CarritoItemRepository;
import com.tienda.plataforma.venta.repository.CarritoRepository;
import com.tienda.plataforma.pagos.repository.TiendaPasarelaRepository;
import com.tienda.plataforma.venta.repository.CheckoutDescuentoRepository;
import com.tienda.plataforma.venta.repository.CheckoutSesionRepository;
import com.tienda.plataforma.venta.repository.DescuentoRepository;
import com.tienda.plataforma.venta.repository.HistorialEstadoPedidoRepository;
import com.tienda.plataforma.venta.repository.PedidoDescuentoRepository;
import com.tienda.plataforma.venta.repository.PedidoDireccionRepository;
import com.tienda.plataforma.venta.repository.PedidoImpuestoRepository;
import com.tienda.plataforma.venta.repository.PedidoItemRepository;
import com.tienda.plataforma.venta.repository.PedidoRepository;
import com.tienda.plataforma.venta.repository.TasaImpuestoRepository;

/**
 * RF-CART-03 y RF-ORDER: confirmación transaccional con locks, snapshots,
 * reserva de stock e historial. Doble confirmación concurrente crea un solo pedido.
 */
@Service
public class PedidoService {

	private final CheckoutService checkoutService;
	private final CheckoutSesionRepository checkouts;
	private final CheckoutDescuentoRepository checkoutDescuentos;
	private final CarritoRepository carritos;
	private final CarritoItemRepository items;
	private final PedidoRepository pedidos;
	private final PedidoItemRepository pedidoItems;
	private final PedidoDireccionRepository pedidoDirecciones;
	private final PedidoImpuestoRepository pedidoImpuestos;
	private final PedidoDescuentoRepository pedidoDescuentos;
	private final HistorialEstadoPedidoRepository historial;
	private final DescuentoRepository descuentos;
	private final ArticuloInventarioRepository articulos;
	private final NivelInventarioRepository niveles;
	private final MovimientoInventarioRepository movimientos;
	private final NotificacionService notificaciones;
	private final FacturacionService facturacion;
	private final PagoService pagosService;
	private final TasaImpuestoRepository tasas;
	private final TiendaPasarelaRepository pasarelasTienda;
	private final SecureRandom aleatorio = new SecureRandom();

	public PedidoService(CheckoutService checkoutService, CheckoutSesionRepository checkouts,
			CheckoutDescuentoRepository checkoutDescuentos, CarritoRepository carritos,
			CarritoItemRepository items, PedidoRepository pedidos,
			PedidoItemRepository pedidoItems, PedidoDireccionRepository pedidoDirecciones,
			PedidoImpuestoRepository pedidoImpuestos, PedidoDescuentoRepository pedidoDescuentos,
			HistorialEstadoPedidoRepository historial, DescuentoRepository descuentos,
			ArticuloInventarioRepository articulos, NivelInventarioRepository niveles,
			MovimientoInventarioRepository movimientos, NotificacionService notificaciones,
			FacturacionService facturacion, PagoService pagosService,
			TasaImpuestoRepository tasas, TiendaPasarelaRepository pasarelasTienda) {
		this.checkoutService = checkoutService;
		this.checkouts = checkouts;
		this.checkoutDescuentos = checkoutDescuentos;
		this.carritos = carritos;
		this.items = items;
		this.pedidos = pedidos;
		this.pedidoItems = pedidoItems;
		this.pedidoDirecciones = pedidoDirecciones;
		this.pedidoImpuestos = pedidoImpuestos;
		this.pedidoDescuentos = pedidoDescuentos;
		this.historial = historial;
		this.descuentos = descuentos;
		this.articulos = articulos;
		this.niveles = niveles;
		this.movimientos = movimientos;
		this.notificaciones = notificaciones;
		this.facturacion = facturacion;
		this.pagosService = pagosService;
		this.tasas = tasas;
		this.pasarelasTienda = pasarelasTienda;
	}

	public CheckoutResponse crearCheckout(Long clienteId, String slug, CrearCheckoutRequest req) {
		return checkoutService.crear(clienteId, slug, req);
	}

	@Transactional
	public PedidoResponse confirmar(Long clienteId, Long tiendaId, Long checkoutId) {
		CheckoutSesion checkout = checkouts.findConBloqueoById(checkoutId)
				.orElseThrow(() -> new NoEncontradoException("checkout"));
		Carrito carrito = checkout.getCarrito();
		if (tiendaId == null || !checkout.getTienda().getId().equals(tiendaId)
				|| !checkout.getCliente().getTienda().getId().equals(tiendaId)
				|| !checkout.getCliente().getId().equals(clienteId)
				|| !carrito.getTienda().getId().equals(tiendaId)
				|| carrito.getCliente() == null
				|| !carrito.getCliente().getId().equals(checkout.getCliente().getId())
				|| !carrito.getCliente().getTienda().getId().equals(tiendaId)) {
			throw new NoEncontradoException("checkout");
		}
		facturacion.exigirActiva(tiendaId);
		if (!CheckoutSesion.PENDIENTE.equals(checkout.getEstado())) {
			throw new ConflictoException("checkout no pendiente");
		}
		if (!Carrito.ACTIVO.equals(carrito.getEstado())) {
			throw new ConflictoException("carrito no activo");
		}
		if (checkout.getExpiraEn() != null && checkout.getExpiraEn().isBefore(Instant.now())) {
			checkout.setEstado(CheckoutSesion.EXPIRADO);
			checkouts.save(checkout);
			throw new ConflictoException("checkout expirado");
		}
		if (pedidos.findByCheckoutSesionId(checkoutId).isPresent()) {
			throw new ConflictoException("checkout ya convertido");
		}
		List<CarritoItem> lineas = items.findByCarritoId(carrito.getId());
		if (lineas.isEmpty()) {
			throw new ConflictoException("carrito vacío");
		}
		for (CarritoItem l : lineas) {
			if (!l.getVariante().getProducto().getTienda().getId().equals(tiendaId)) {
				throw new NoEncontradoException("checkout");
			}
			if (!l.getVariante().comprable()
					|| l.getVariante().precioVigente().compareTo(l.getPrecioUnitario()) != 0) {
				throw new ConflictoException("precios cambiaron, reinicia el checkout");
			}
		}

		Pedido pedido = new Pedido();
		pedido.setTienda(checkout.getTienda());
		pedido.setCliente(checkout.getCliente());
		pedido.setCheckoutSesion(checkout);
		pedido.setNumeroPedido(generarNumero(checkout.getTienda().getId()));
		/** Stripe test: si la tienda tiene pasarela activa, el pedido nace
		 * PENDIENTE y el cobro lo confirma el webhook (Payment Element);
		 * sin pasarela sigue el mock instantáneo (decisión 2026-11-26). */
		boolean conStripe = pasarelasTienda
				.findByTiendaIdAndPasarela_CodigoAndActivoTrue(checkout.getTienda().getId(), "stripe")
				.isPresent();
		pedido.setEstado(conStripe ? Pedido.PENDIENTE : Pedido.PAGADO);
		pedido.setMoneda(checkout.getMoneda());
		pedido.setSubtotal(checkout.getSubtotal());
		pedido.setDescuentoTotal(checkout.getDescuentoTotal());
		pedido.setImpuestoTotal(checkout.getImpuestoTotal());
		pedido.setEnvioTotal(checkout.getEnvioTotal());
		pedido.setTotal(checkout.getTotal());
		pedido.setEmailContacto(checkout.getEmailContacto());
		pedido.setTelefonoContacto(checkout.getTelefonoContacto());
		pedido.setNotasCliente(checkout.getNotasCliente());
		pedido.setRealizadoEn(Instant.now());
		pedido.setCreadoEn(Instant.now());
		pedido.setActualizadoEn(Instant.now());
		pedidos.save(pedido);

		if (checkout.getDescuento() != null
				|| !checkoutDescuentos.findByCheckoutSesionId(checkout.getId()).isEmpty()) {
			consumirDescuentos(pedido, checkout);
		}

		for (CarritoItem l : lineas) {
			PedidoItem item = new PedidoItem();			item.setPedido(pedido);
			item.setVariante(l.getVariante());
			item.setProductoTitulo(l.getVariante().getProducto().getTituloPublicado());
			item.setVarianteTitulo(l.getVariante().skuVigente());
			item.setSku(l.getVariante().skuVigente());
			item.setCantidad(l.getCantidad());
			item.setPrecioUnitario(l.getPrecioUnitario());
			item.setCostoUnitario(l.getVariante().costoVigente());
			item.setPrecioTotal(l.getPrecioUnitario().multiply(BigDecimal.valueOf(l.getCantidad())));
			pedidoItems.save(item);
			reservarStock(pedido, l);
		}

		copiarDireccion(pedido, checkout.getDireccionEnvio(), PedidoDireccion.ENVIO);
		if (!checkout.getDireccionFacturacion().getId()
				.equals(checkout.getDireccionEnvio().getId())) {
			copiarDireccion(pedido, checkout.getDireccionFacturacion(), PedidoDireccion.FACTURACION);
		}

		PedidoImpuesto impuesto = new PedidoImpuesto();
		impuesto.setPedido(pedido);
		impuesto.setPedidoItem(null);
		impuesto.setTitulo("Impuesto checkout");
		impuesto.setTasa(tasaRealCheckout(checkout));
		impuesto.setMonto(checkout.getImpuestoTotal());
		impuesto.setCreadoEn(Instant.now());
		pedidoImpuestos.save(impuesto);

		if (conStripe) {
			HistorialEstadoPedido h = new HistorialEstadoPedido();
			h.setPedido(pedido);
			h.setEstadoAnterior(null);
			h.setEstadoNuevo(Pedido.PENDIENTE);
			h.setComentario("Pedido creado, pago pendiente (stripe test, checkout " + checkout.getId() + ")");
			h.setCreadoEn(Instant.now());
			historial.save(h);
		} else {
			pagosService.registrarPagoSimulado(pedido, checkout.getId());

			HistorialEstadoPedido h = new HistorialEstadoPedido();
			h.setPedido(pedido);
			h.setEstadoAnterior(null);
			h.setEstadoNuevo(Pedido.PAGADO);
			h.setComentario("Pedido creado y pago simulado aprobado (checkout " + checkout.getId() + ")");
			h.setCreadoEn(Instant.now());
			historial.save(h);
		}

		checkout.setEstado(CheckoutSesion.COMPLETADO);
		checkouts.save(checkout);
		carrito.setEstado(Carrito.CONVERTIDO);
		carrito.setActualizadoEn(Instant.now());
		carritos.save(carrito);

		notificaciones.notificar(checkout.getTienda().getId(), NotificacionService.NUEVO_PEDIDO,
				Map.of("pedidoId", pedido.getId(), "numero", pedido.getNumeroPedido(), "total",
						pedido.getTotal().toString()));
		if (!conStripe) {
			notificaciones.notificar(checkout.getTienda().getId(), NotificacionService.PEDIDO_PAGADO,
					Map.of("pedidoId", pedido.getId(), "numero", pedido.getNumeroPedido()));
		}
		return new PedidoResponse(pedido.getId(), pedido.getNumeroPedido(), pedido.getEstado(), pedido.getTotal(),
				pedido.getRealizadoEn(), pedido.getEmailContacto(), pedido.getTelefonoContacto(),
				pedido.getNotasCliente());
	}

	/** Revalida con bloqueo, registra las aplicaciones y consume un uso por código (RF-DISC-02). */
	private void consumirDescuentos(Pedido pedido, CheckoutSesion checkout) {
		var filas = checkoutDescuentos.findByCheckoutSesionId(checkout.getId());
		if (filas.isEmpty() && checkout.getDescuento() != null) {
			consumirUno(pedido, checkout.getDescuento().getId(), checkout.getDescuentoTotal());
			return;
		}
		for (var fila : filas) {
			consumirUno(pedido, fila.getDescuento().getId(), fila.getMontoAplicado());
		}
	}

	private void consumirUno(Pedido pedido, Long descuentoId, BigDecimal monto) {
		Descuento descuento = descuentos.findConBloqueoById(descuentoId)
				.orElseThrow(() -> new NoEncontradoException("descuento"));
		if (!descuento.vigente(Instant.now())) {
			throw new ConflictoException("descuento vencido");
		}
		if (descuento.getUsoMaximo() != null && descuento.getUsosActuales() >= descuento.getUsoMaximo()) {
			throw new ConflictoException("descuento agotado");
		}
		PedidoDescuento aplicacion = new PedidoDescuento();
		aplicacion.setPedido(pedido);
		aplicacion.setDescuento(descuento);
		aplicacion.setMontoAplicado(monto);
		pedidoDescuentos.save(aplicacion);
		descuento.setUsosActuales(descuento.getUsosActuales() + 1);
		descuentos.save(descuento);
	}

	/** Reserva con bloqueo por nivel; falla si no hay vendible (controlaStock).
	 * Sin ficha = nunca abastecida → agotada (estilo Shopify: nace con qty 0). */
	private void reservarStock(Pedido pedido, CarritoItem linea) {
		ArticuloInventario articulo = articulos.findByVarianteId(linea.getVariante().getId()).orElse(null);
		if (articulo == null) {
			throw new ConflictoException("sin stock para " + linea.getVariante().skuVigente());
		}
		if (!Boolean.TRUE.equals(articulo.getControlaStock())) {
			return;
		}
		int pendiente = linea.getCantidad();
		List<NivelInventario> candidatos = niveles.findByArticuloId(articulo.getId());
		for (NivelInventario n : candidatos) {
			if (pendiente <= 0) {
				break;
			}
			int toma = Math.min(pendiente, n.vendible());
			if (toma <= 0) {
				continue;
			}
			if (niveles.reservarSiHayStock(n.getId(), toma) == 0) {
				continue;
			}
			NivelInventario nivel = niveles.findById(n.getId())
					.orElseThrow(() -> new NoEncontradoException("nivel"));
			MovimientoInventario mov = new MovimientoInventario();
			mov.setNivel(nivel);
			mov.setTipoMovimiento(MovimientoInventario.RESERVA);
			mov.setCantidad(toma);
			mov.setMotivo("Reserva del pedido " + pedido.getNumeroPedido());
			mov.setReferencia(pedido.getNumeroPedido());
			mov.setCreadoEn(Instant.now());
			movimientos.save(mov);
			pendiente -= toma;
		}
		if (pendiente > 0) {
			throw new ConflictoException("sin stock para " + linea.getVariante().skuVigente());
		}
	}

	private void copiarDireccion(Pedido pedido, com.tienda.plataforma.tenants.entity.Direccion origen, String tipo) {
		PedidoDireccion d = new PedidoDireccion();
		d.setPedido(pedido);
		d.setTipo(tipo);
		d.setLinea1(origen.getLinea1());
		d.setLinea2(origen.getLinea2());
		d.setCiudad(origen.getCiudad());
		d.setDepartamento(origen.getDepartamento());
		d.setCodigoPostal(origen.getCodigoPostal());
		d.setPais(origen.getPais());
		pedidoDirecciones.save(d);
	}

	/**
	 * Tasa real aplicada en el checkout (mismo criterio que `CheckoutService`:
	 * departamento → país → primera activa → 0%). El histórico la congela
	 * en `pedido_impuestos` y no cambia aunque se editen las tasas (V9).
	 */
	private BigDecimal tasaRealCheckout(CheckoutSesion checkout) {
		List<TasaImpuesto> vivas = tasas.findByTiendaIdAndActivoTrue(checkout.getTienda().getId());
		if (vivas.isEmpty()) {
			return BigDecimal.ZERO;
		}
		com.tienda.plataforma.tenants.entity.Direccion destino = checkout.getDireccionEnvio();
		String depto = destino == null ? null : texto(destino.getDepartamento());
		String pais = destino == null ? null : texto(destino.getPais());
		if (depto != null) {
			String nd = normalizar(depto);
			for (TasaImpuesto t : vivas) {
				if (t.getDepartamento() != null && coincide(nd, normalizar(t.getDepartamento()))) {
					return t.getPorcentaje();
				}
			}
		}
		if (pais != null) {
			String np = normalizar(pais);
			for (TasaImpuesto t : vivas) {
				if (t.getDepartamento() == null && t.getPais() != null
						&& coincide(np, normalizar(t.getPais()))) {
					return t.getPorcentaje();
				}
			}
		}
		return vivas.get(0).getPorcentaje();
	}

	private static boolean coincide(String a, String b) {
		return a.equals(b) || a.startsWith(b) || b.startsWith(a);
	}

	private static String normalizar(String valor) {
		String sinAcentos = java.text.Normalizer.normalize(valor, java.text.Normalizer.Form.NFD)
				.replaceAll("\\p{M}", "");
		return sinAcentos.toLowerCase(java.util.Locale.ROOT).trim();
	}

	private static String texto(String valor) {
		if (valor == null) {
			return null;
		}
		String limpio = valor.trim();
		return limpio.isEmpty() ? null : limpio;
	}

	private String generarNumero(Long tiendaId) {
		for (int i = 0; i < 3; i++) {
			String numero = "T" + tiendaId + "-" + Instant.now().getEpochSecond() + "-"
					+ (1000 + aleatorio.nextInt(9000));
			if (pedidos.findByNumeroPedido(numero).isEmpty()) {
				return numero;
			}
		}
		throw new ConflictoException("reintenta la confirmación");
	}

	/** Suma con redondeo uniforme para verificaciones. */
	static BigDecimal escala(BigDecimal valor) {
		return valor.setScale(2, RoundingMode.HALF_UP);
	}
}
