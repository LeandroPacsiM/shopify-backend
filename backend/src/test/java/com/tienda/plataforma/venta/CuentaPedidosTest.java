package com.tienda.plataforma.venta;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.catalogo.entity.Producto;
import com.tienda.plataforma.catalogo.entity.ProductoVariante;
import com.tienda.plataforma.catalogo.repository.ProductoRepository;
import com.tienda.plataforma.catalogo.repository.ProductoVarianteRepository;
import com.tienda.plataforma.inventario.entity.ArticuloInventario;
import com.tienda.plataforma.inventario.repository.ArticuloInventarioRepository;
import com.tienda.plataforma.pagos.entity.Pago;
import com.tienda.plataforma.pagos.repository.PagoEventoRepository;
import com.tienda.plataforma.pagos.repository.PagoRepository;
import com.tienda.plataforma.platform.facturacion.entity.Suscripcion;
import com.tienda.plataforma.platform.facturacion.repository.SuscripcionRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Cliente;
import com.tienda.plataforma.tenants.entity.Direccion;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.tenants.repository.DireccionRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.venta.dto.CheckoutResponse;
import com.tienda.plataforma.venta.dto.CrearCheckoutRequest;
import com.tienda.plataforma.venta.dto.PedidoResponse;
import com.tienda.plataforma.venta.entity.Carrito;
import com.tienda.plataforma.venta.entity.CarritoItem;
import com.tienda.plataforma.venta.entity.MetodoEnvio;
import com.tienda.plataforma.venta.entity.Pedido;
import com.tienda.plataforma.venta.repository.CarritoItemRepository;
import com.tienda.plataforma.venta.repository.CarritoRepository;
import com.tienda.plataforma.venta.repository.HistorialEstadoPedidoRepository;
import com.tienda.plataforma.venta.repository.MetodoEnvioRepository;
import com.tienda.plataforma.venta.repository.PedidoRepository;
import com.tienda.plataforma.venta.service.PedidoService;

/** RF-STORE-02 (decisión 2026-11-26): el customer ve sus pedidos con fecha,
 * estado y detalle (items + dirección), y el checkout de demo deja el pedido
 * PAGADO con su pago simulado en `pagos`/`pago_eventos`. Titularidad cruzada
 * cliente/tienda → 404. Rollback al final. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class CuentaPedidosTest {

	@Autowired
	MockMvc mvc;
	@Autowired
	JwtService jwtService;
	@Autowired
	PedidoService pedidos;
	@Autowired
	PedidoRepository pedidoRepository;
	@Autowired
	HistorialEstadoPedidoRepository historialRepository;
	@Autowired
	PagoRepository pagoRepository;
	@Autowired
	PagoEventoRepository pagoEventoRepository;
	@Autowired
	UsuarioRepository usuarios;
	@Autowired
	ClienteRepository clientes;
	@Autowired
	TiendaRepository tiendas;
	@Autowired
	ProductoRepository productos;
	@Autowired
	ProductoVarianteRepository variantes;
	@Autowired
	ArticuloInventarioRepository articulos;
	@Autowired
	DireccionRepository direcciones;
	@Autowired
	MetodoEnvioRepository metodos;
	@Autowired
	CarritoRepository carritos;
	@Autowired
	CarritoItemRepository carritoItems;
	@Autowired
	SuscripcionRepository suscripciones;

	private record Fixtures(Long clienteId, Long tiendaId, String slug, String carritoToken,
			Long direccionId, Long metodoId, String sku, Long varianteId) {
	}

	private record Compra(Fixtures fx, Long checkoutId, PedidoResponse pedido) {
	}

	@Test
	void listadoTraeFechaYEstadoPagado() throws Exception {
		Compra compra = confirmar(fixtures("cp-"));

		mvc.perform(get("/api/storefront/{slug}/cuenta/pedidos", compra.fx().slug())
				.header("Authorization", "Bearer " + jwtCliente(compra.fx()))
				.header("X-Tienda-Slug", compra.fx().slug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].id").value(compra.pedido().id()))
				.andExpect(jsonPath("$[0].numeroPedido").value(compra.pedido().numeroPedido()))
				.andExpect(jsonPath("$[0].estado").value("pagado"))
				.andExpect(jsonPath("$[0].total").value(30.0))
				.andExpect(jsonPath("$[0].realizadoEn").isNotEmpty());
	}

	@Test
	void detalleExponeItemsTotalesYDireccion() throws Exception {
		Compra compra = confirmar(fixtures("cd-"));

		mvc.perform(get("/api/storefront/{slug}/cuenta/pedidos/{id}", compra.fx().slug(), compra.pedido().id())
				.header("Authorization", "Bearer " + jwtCliente(compra.fx()))
				.header("X-Tienda-Slug", compra.fx().slug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.estado").value("pagado"))
				.andExpect(jsonPath("$.notasCliente").value("Regalo: con moño"))
				.andExpect(jsonPath("$.subtotal").value(30.0))
				.andExpect(jsonPath("$.total").value(30.0))
				.andExpect(jsonPath("$.items.length()").value(1))
				.andExpect(jsonPath("$.items[0].sku").value(compra.fx().sku()))
				.andExpect(jsonPath("$.items[0].cantidad").value(1))
				.andExpect(jsonPath("$.items[0].precioUnitario").value(30.0))
				.andExpect(jsonPath("$.items[0].precioTotal").value(30.0))
				.andExpect(jsonPath("$.direccionEnvio.linea1").value("Calle 1"))
				.andExpect(jsonPath("$.direccionEnvio.ciudad").value("Lima"));
	}

	@Test
	void detalleDeOtroClienteDa404() throws Exception {
		Compra compra = confirmar(fixtures("ca-"));
		Cliente ajeno = clienteEn(compra.fx().tiendaId());

		mvc.perform(get("/api/storefront/{slug}/cuenta/pedidos/{id}", compra.fx().slug(), compra.pedido().id())
				.header("Authorization", "Bearer " + jwtService.accesoCliente(ajeno.getId(), compra.fx().tiendaId()))
				.header("X-Tienda-Slug", compra.fx().slug()))
				.andExpect(status().isNotFound());
	}

	@Test
	void detalleCrossTiendaEsProhibido() throws Exception {
		Compra compra = confirmar(fixtures("cx-"));
		Tienda otra = tiendaNueva("cxt-");
		Cliente foraneo = clienteEn(otra.getId());

		/* El filtro de seguridad rechaza el JWT customer de otra tienda (aud
		 * de tienda distinta) con 403 antes de llegar al controller. */
		mvc.perform(get("/api/storefront/{slug}/cuenta/pedidos/{id}", compra.fx().slug(), compra.pedido().id())
				.header("Authorization", "Bearer " + jwtService.accesoCliente(foraneo.getId(), otra.getId()))
				.header("X-Tienda-Slug", compra.fx().slug()))
				.andExpect(status().isForbidden());
	}

	@Test
	void confirmarDejaPagoSimuladoAprobadoConEventoEHistorial() {
		Compra compra = confirmar(fixtures("cs-"));

		Pedido pedido = pedidoRepository.findById(compra.pedido().id()).orElseThrow();
		assertEquals(Pedido.PAGADO, pedido.getEstado());

		var pagos = pagoRepository.findByPedidoId(pedido.getId());
		assertEquals(1, pagos.size());
		Pago pago = pagos.get(0);
		assertEquals(Pago.APROBADO, pago.getEstado());
		assertEquals(0, new BigDecimal("30.00").compareTo(pago.getMonto()));
		assertEquals("confirmar:" + compra.checkoutId(), pago.getTransaccionExternaId());
		assertFalse(pagoEventoRepository.findByPagoId(pago.getId()).isEmpty());

		var historial = historialRepository.findByPedidoIdOrderByIdAsc(pedido.getId());
		assertEquals(1, historial.size());
		assertEquals(Pedido.PAGADO, historial.get(0).getEstadoNuevo());
	}

	@Test
	void listadoOrdenaDelMasNuevoAlMasViejo() throws Exception {
		Fixtures fx = fixtures("co-");
		Compra primera = confirmar(fx);
		PedidoResponse segunda = confirmarConCarritoNuevo(fx);

		mvc.perform(get("/api/storefront/{slug}/cuenta/pedidos", fx.slug())
				.header("Authorization", "Bearer " + jwtCliente(fx))
				.header("X-Tienda-Slug", fx.slug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].id").value(segunda.id()))
				.andExpect(jsonPath("$[1].id").value(primera.pedido().id()));
	}

	// ---------- helpers ----------

	private String jwtCliente(Fixtures fx) {
		return jwtService.accesoCliente(fx.clienteId(), fx.tiendaId());
	}

	private Compra confirmar(Fixtures fx) {
		var req = new CrearCheckoutRequest(fx.carritoToken(), fx.direccionId(), fx.direccionId(),
				fx.metodoId(), null, "cli@example.com", "999888777", "Regalo: con moño");
		CheckoutResponse checkout = pedidos.crearCheckout(fx.clienteId(), fx.slug(), req);
		PedidoResponse pedido = pedidos.confirmar(fx.clienteId(), fx.tiendaId(), checkout.id());
		return new Compra(fx, checkout.id(), pedido);
	}

	/** Segunda compra del mismo cliente: el carrito de `fixtures` ya se consumió. */
	private PedidoResponse confirmarConCarritoNuevo(Fixtures fx) {
		Carrito carrito = new Carrito();
		carrito.setTienda(tiendas.findById(fx.tiendaId()).orElseThrow());
		carrito.setCliente(clientes.findById(fx.clienteId()).orElseThrow());
		carrito.setToken("cptok2-" + UUID.randomUUID().toString().substring(0, 8));
		carrito.setMoneda("PEN");
		carrito.setEstado(Carrito.ACTIVO);
		carritos.save(carrito);

		CarritoItem item = new CarritoItem();
		item.setCarrito(carrito);
		item.setVariante(variantes.findById(fx.varianteId()).orElseThrow());
		item.setCantidad(1);
		item.setPrecioUnitario(new BigDecimal("30.00"));
		carritoItems.save(item);

		var req = new CrearCheckoutRequest(carrito.getToken(), fx.direccionId(), fx.direccionId(),
				fx.metodoId(), null, "cli@example.com", "999888777", null);
		CheckoutResponse checkout = pedidos.crearCheckout(fx.clienteId(), fx.slug(), req);
		return pedidos.confirmar(fx.clienteId(), fx.tiendaId(), checkout.id());
	}

	private Tienda tiendaNueva(String prefijo) {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		Tienda tienda = new Tienda();
		tienda.setNombre(prefijo + tag);
		tienda.setSlug(prefijo + tag);
		tienda.setActiva(true);
		return tiendas.save(tienda);
	}

	private Cliente clienteEn(Long tiendaId) {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		Usuario usuario = new Usuario();
		usuario.setEmail("cx-" + tag + "@example.com");
		usuario.setPasswordHash("x");
		usuario.setActivo(true);
		usuario.setEmailVerificado(true);
		usuario.setTotpHabilitado(false);
		usuario.setIntentosFallidos(0);
		usuarios.save(usuario);
		Cliente cliente = new Cliente();
		cliente.setTienda(tiendas.findById(tiendaId).orElseThrow());
		cliente.setAceptaMarketing(false);
		cliente.setEmail(usuario.getEmail());
		return clientes.save(cliente);
	}

	private Fixtures fixtures(String prefijo) {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		Tienda tienda = new Tienda();
		tienda.setNombre(prefijo + tag);
		tienda.setSlug(prefijo + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);

		Usuario usuario = new Usuario();
		usuario.setEmail(prefijo + tag + "@example.com");
		usuario.setPasswordHash("x");
		usuario.setActivo(true);
		usuario.setEmailVerificado(true);
		usuario.setTotpHabilitado(false);
		usuario.setIntentosFallidos(0);
		usuarios.save(usuario);

		Cliente cliente = new Cliente();
		cliente.setTienda(tienda);
		cliente.setAceptaMarketing(false);
		cliente.setEmail(usuario.getEmail());
		clientes.save(cliente);

		Producto producto = new Producto();
		producto.setTienda(tienda);
		producto.setTitulo(prefijo + tag);
		producto.setSlug("p" + prefijo + tag);
		producto.setEstado(Producto.ACTIVO);
		productos.save(producto);

		String sku = "CPED-" + tag;
		ProductoVariante variante = new ProductoVariante();
		variante.setProducto(producto);
		variante.setSku(sku);
		variante.setPrecio(new BigDecimal("30.00"));
		variante.setActivo(true);
		variantes.save(variante);

		ArticuloInventario articulo = new ArticuloInventario();
		articulo.setVariante(variante);
		articulo.setRequiereEnvio(false);
		articulo.setControlaStock(false);
		articulos.save(articulo);

		Direccion direccion = new Direccion();
		direccion.setCliente(cliente);
		direccion.setLinea1("Calle 1");
		direccion.setCiudad("Lima");
		direccion.setPais("PE");
		direcciones.save(direccion);

		MetodoEnvio metodo = new MetodoEnvio();
		metodo.setTienda(tienda);
		metodo.setNombre("Digital");
		metodo.setPrecio(BigDecimal.ZERO);
		metodo.setActivo(true);
		metodos.save(metodo);

		Carrito carrito = new Carrito();
		carrito.setTienda(tienda);
		carrito.setCliente(cliente);
		carrito.setToken("cptok-" + tag);
		carrito.setMoneda("PEN");
		carrito.setEstado(Carrito.ACTIVO);
		carritos.save(carrito);

		CarritoItem item = new CarritoItem();
		item.setCarrito(carrito);
		item.setVariante(variante);
		item.setCantidad(1);
		item.setPrecioUnitario(new BigDecimal("30.00"));
		carritoItems.save(item);

		Suscripcion suscripcion = new Suscripcion();
		suscripcion.setTienda(tienda);
		suscripcion.setPlan(Suscripcion.MENSUAL);
		suscripcion.setEstado(Suscripcion.ACTIVA);
		suscripcion.setPeriodoFin(java.time.Instant.now().plusSeconds(30L * 24 * 60 * 60));
		suscripciones.save(suscripcion);

		return new Fixtures(cliente.getId(), tienda.getId(), tienda.getSlug(), carrito.getToken(),
				direccion.getId(), metodo.getId(), sku, variante.getId());
	}
}
