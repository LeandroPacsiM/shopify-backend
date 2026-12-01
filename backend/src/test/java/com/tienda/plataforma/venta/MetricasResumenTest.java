package com.tienda.plataforma.venta;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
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
import com.tienda.plataforma.inventario.entity.NivelInventario;
import com.tienda.plataforma.inventario.entity.Ubicacion;
import com.tienda.plataforma.inventario.repository.ArticuloInventarioRepository;
import com.tienda.plataforma.inventario.repository.NivelInventarioRepository;
import com.tienda.plataforma.inventario.repository.UbicacionRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Cliente;
import com.tienda.plataforma.tenants.entity.Direccion;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.tenants.repository.DireccionRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;
import com.tienda.plataforma.venta.entity.Pedido;
import com.tienda.plataforma.venta.entity.PedidoItem;
import com.tienda.plataforma.venta.repository.PedidoItemRepository;
import com.tienda.plataforma.venta.repository.PedidoRepository;

import java.util.List;

/** RF-MET-01 (Fase 1, Nivel 1): el resumen trae ventas/top/stock reales
 * y pendiente/cancelado no suman. Rollback al final. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class MetricasResumenTest {

	@Autowired
	MockMvc mvc;
	@Autowired
	JwtService jwtService;
	@Autowired
	UsuarioRepository usuarios;
	@Autowired
	ClienteRepository clientes;
	@Autowired
	TiendaRepository tiendas;
	@Autowired
	TiendaUsuarioRepository vinculos;
	@Autowired
	PedidoRepository pedidos;
	@Autowired
	PedidoItemRepository pedidoItems;
	@Autowired
	ProductoRepository productos;
	@Autowired
	ProductoVarianteRepository variantes;
	@Autowired
	ArticuloInventarioRepository articulos;
	@Autowired
	UbicacionRepository ubicaciones;
	@Autowired
	NivelInventarioRepository niveles;
	@Autowired
	com.tienda.plataforma.venta.repository.TasaImpuestoRepository tasas;
	@Autowired
	DireccionRepository direcciones;
	@Autowired
	org.springframework.context.ApplicationContext contexto;
	@Autowired
	com.tienda.plataforma.venta.service.VisitaService visitas;

	Tienda tienda;
	String jwtOwner;
	String base;

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("M-" + tag);
		tienda.setSlug("m-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);

		Usuario owner = nuevoUsuario("mo-" + tag);
		TiendaUsuario v = new TiendaUsuario();
		v.setTienda(tienda);
		v.setUsuario(owner);
		v.setRolTienda(TiendaUsuario.STORE_OWNER);
		vinculos.save(v);
		jwtOwner = jwtService.acceso(owner.getId(), List.of());
		base = "/api/tienda/metricas/resumen";

		Cliente cliente = nuevoCliente("mc-" + tag);

		Producto producto = new Producto();
		producto.setTienda(tienda);
		producto.setTitulo("Top " + tag);
		producto.setSlug("mpt-" + tag);
		producto.setEstado(Producto.ACTIVO);
		productos.save(producto);

		ProductoVariante variante = new ProductoVariante();
		variante.setProducto(producto);
		variante.setSku("MSKU-" + tag);
		variante.setPrecio(new BigDecimal("40.00"));
		variante.setActivo(true);
		variantes.save(variante);

		// 2 pagados de hoy: 40 + 40 = 80.
		for (int i = 0; i < 2; i++) {
			Pedido p = nuevoPedido(cliente, "MP-" + tag + "-" + i, Pedido.PAGADO,
					new BigDecimal("40.00"));
			nuevoItem(p, variante, 1, new BigDecimal("40.00"));
		}
		// 1 pendiente de 200: no suma (sin cobro).
		nuevoPedido(cliente, "MP-" + tag + "-P", Pedido.PENDIENTE, new BigDecimal("200.00"));
		// 1 cancelado de 300: no suma.
		nuevoPedido(cliente, "MP-" + tag + "-C", Pedido.CANCELADO, new BigDecimal("300.00"));

		// Stock bajo: vendible = 3.
		ArticuloInventario articulo = new ArticuloInventario();
		articulo.setVariante(variante);
		articulo.setRequiereEnvio(true);
		articulo.setControlaStock(true);
		articulos.save(articulo);
		Ubicacion sede = new Ubicacion();
		sede.setTienda(tienda);
		sede.setNombre("Sede " + tag);
		ubicaciones.save(sede);
		NivelInventario nivel = new NivelInventario();
		nivel.setArticulo(articulo);
		nivel.setUbicacion(sede);
		nivel.setDisponible(5);
		nivel.setReservado(2);
		niveles.save(nivel);
	}

	@Test
	void resumenConDatosReales() throws Exception {
		mvc.perform(get(base)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.ventasHoy").value(80.0))
				.andExpect(jsonPath("$.ventas7d").value(80.0))
				.andExpect(jsonPath("$.ventas30d").value(80.0))
				.andExpect(jsonPath("$.pedidosHoy").value(2))
				.andExpect(jsonPath("$.pedidosPorEstado.pagado").value(2))
				.andExpect(jsonPath("$.pedidosPorEstado.pendiente").value(1))
				.andExpect(jsonPath("$.pedidosPorEstado.cancelado").value(1))
				.andExpect(jsonPath("$.ticketPromedio30d").value(40.0))
				.andExpect(jsonPath("$.clientesTotal").value(1))
				.andExpect(jsonPath("$.clientesNuevos30d").value(1))
				.andExpect(jsonPath("$.topProductos.length()").value(1))
				.andExpect(jsonPath("$.topProductos[0].unidades").value(2))
				.andExpect(jsonPath("$.topProductos[0].ingresos").value(80.0))
				.andExpect(jsonPath("$.topProductos[0].margenUnitario").doesNotExist())
				.andExpect(jsonPath("$.stockBajo.length()").value(1))
				.andExpect(jsonPath("$.stockBajo[0].vendible").value(3))
				// Nivel 2: sin costo en líneas → margen 0, sin base → pct null.
				.andExpect(jsonPath("$.margenBruto30d").value(0.0))
				.andExpect(jsonPath("$.margenPorcentaje30d").doesNotExist())
				.andExpect(jsonPath("$.igvCobrado30d").value(0.0))
				.andExpect(jsonPath("$.lineasSinCosto30d").value(2));
	}

	@Test
	void sinAuthSeRechaza() throws Exception {
		mvc.perform(get(base)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isForbidden());
	}

	@Test
	void nivel3VisitasConversionYCurva() throws Exception {
		// 3 visitas hoy (2 POST + 1 directa por servicio) y 2 pedidos venta.
		mvc.perform(post("/api/storefront/{slug}/visita", tienda.getSlug()))
				.andExpect(status().isNoContent());
		mvc.perform(post("/api/storefront/{slug}/visita", tienda.getSlug()))
				.andExpect(status().isNoContent());
		visitas.registrar(tienda.getId());

		mvc.perform(get(base)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.visitas30d").value(3))
				.andExpect(jsonPath("$.conversion30d").value(66.67))
				.andExpect(jsonPath("$.curvaDiaria.length()").value(30))
				.andExpect(jsonPath(String.format("$.curvaDiaria[?(@.fecha == '%s')].visitas",
						java.time.LocalDate.now(java.time.ZoneOffset.UTC))).value(3))
				.andExpect(jsonPath(String.format("$.curvaDiaria[?(@.fecha == '%s')].pedidos",
						java.time.LocalDate.now(java.time.ZoneOffset.UTC))).value(2));

		// Tienda inexistente: el filtro la niega (403) antes de llegar;
		// lo importante es que no cuenta nada.
		mvc.perform(post("/api/storefront/{slug}/visita", "no-existe-" + UUID.randomUUID()))
				.andExpect(status().isForbidden());
	}

	@Test
	void nivel2MargenIgvYTasaPorDestino() throws Exception {
		// Costo 25 sobre precio 40 → margen 15/unidad (2 unidades = 30.00, 37.5%).
		variantes.findAll().forEach(v -> {
			v.setCosto(new BigDecimal("25.00"));
			variantes.save(v);
		});
		// Reestima el snapshot de los items pagados (decisión: snapshot al confirmar).
		pedidoItems.findAll().forEach(i -> {
			i.setCostoUnitario(new BigDecimal("25.00"));
			pedidoItems.save(i);
		});

		mvc.perform(get(base)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.margenBruto30d").value(30.0))
				.andExpect(jsonPath("$.margenPorcentaje30d").value(37.5))
				.andExpect(jsonPath("$.topProductos[0].margenUnitario").value(15.0))
				.andExpect(jsonPath("$.lineasSinCosto30d").value(0));
	}

	@Test
	void igvPorDestinoDepartamentoPaisYSinTasa() {
		com.tienda.plataforma.venta.service.CheckoutService checkout =
				contexto.getBean(com.tienda.plataforma.venta.service.CheckoutService.class);

		com.tienda.plataforma.venta.entity.TasaImpuesto nacional =
				new com.tienda.plataforma.venta.entity.TasaImpuesto();
		nacional.setTienda(tienda);
		nacional.setNombre("IGV Test");
		nacional.setPais("PE");
		nacional.setDepartamento(null);
		nacional.setPorcentaje(new BigDecimal("18.00"));
		nacional.setActivo(true);
		tasas.save(nacional);

		com.tienda.plataforma.venta.entity.TasaImpuesto regional =
				new com.tienda.plataforma.venta.entity.TasaImpuesto();
		regional.setTienda(tienda);
		regional.setNombre("IGV Cusco");
		regional.setPais("PE");
		regional.setDepartamento("Cusco");
		regional.setPorcentaje(new BigDecimal("10.00"));
		regional.setActivo(true);
		tasas.save(regional);

		com.tienda.plataforma.tenants.entity.Direccion lima = direccion("Lima", "PE");
		com.tienda.plataforma.tenants.entity.Direccion cusco = direccion("Cusco", "PE");
		com.tienda.plataforma.tenants.entity.Direccion bogota =
				direccion("Cundinamarca", "CO");

		assertEquals(new BigDecimal("10.00"),
				checkout.tasaParaDestino(tienda.getId(), cusco));
		assertEquals(new BigDecimal("18.00"),
				checkout.tasaParaDestino(tienda.getId(), lima));
		assertEquals(new BigDecimal("18.00"),
				checkout.tasaParaDestino(tienda.getId(), bogota));

		// Tolerancia real: el cliente escribe el nombre ("Perú"), la tasa
		// guarda el código ("PE"); " lima " con espacios también vale.
		assertEquals(new BigDecimal("18.00"),
				checkout.tasaParaDestino(tienda.getId(), direccion(" lima ", "Perú")));
		assertEquals(new BigDecimal("10.00"),
				checkout.tasaParaDestino(tienda.getId(), direccion("CUSCO", "pe")));

		Tienda sinTasa = new Tienda();
		sinTasa.setNombre("ST-" + UUID.randomUUID().toString().substring(0, 8));
		sinTasa.setSlug("st-" + UUID.randomUUID().toString().substring(0, 8));
		sinTasa.setActiva(true);
		tiendas.save(sinTasa);
		assertEquals(BigDecimal.ZERO,
				checkout.tasaParaDestino(sinTasa.getId(), cusco));
	}

	// ---------- helpers ----------

	private Usuario nuevoUsuario(String tag) {
		Usuario u = new Usuario();
		u.setEmail(tag + "@example.com");
		u.setPasswordHash("x");
		u.setActivo(true);
		u.setEmailVerificado(true);
		u.setIntentosFallidos(0);
		return usuarios.save(u);
	}

	private Direccion direccion(String departamento, String pais) {
		Direccion d = new Direccion();
		d.setCliente(clientes.findByTiendaId(tienda.getId()).get(0));
		d.setLinea1("Calle 1");
		d.setCiudad("Ciudad");
		d.setDepartamento(departamento);
		d.setPais(pais);
		return direcciones.save(d);
	}

	private Cliente nuevoCliente(String tag) {
		Usuario dueno = nuevoUsuario(tag);
		Cliente cliente = new Cliente();
		cliente.setTienda(tienda);
		cliente.setAceptaMarketing(false);
		cliente.setEmail(dueno.getEmail());
		return clientes.save(cliente);
	}

	private Pedido nuevoPedido(Cliente cliente, String numero, String estado, BigDecimal total) {
		Pedido p = new Pedido();
		p.setTienda(tienda);
		p.setCliente(cliente);
		p.setNumeroPedido(numero);
		p.setEstado(estado);
		p.setMoneda("PEN");
		p.setSubtotal(total);
		p.setImpuestoTotal(BigDecimal.ZERO);
		p.setEnvioTotal(BigDecimal.ZERO);
		p.setDescuentoTotal(BigDecimal.ZERO);
		p.setTotal(total);
		p.setRealizadoEn(Instant.now());
		return pedidos.save(p);
	}

	private void nuevoItem(Pedido pedido, ProductoVariante variante, int cantidad, BigDecimal unitario) {
		PedidoItem item = new PedidoItem();
		item.setPedido(pedido);
		item.setVariante(variante);
		item.setProductoTitulo("Top");
		item.setVarianteTitulo(variante.getSku());
		item.setSku(variante.getSku());
		item.setCantidad(cantidad);
		item.setPrecioUnitario(unitario);
		item.setPrecioTotal(unitario.multiply(BigDecimal.valueOf(cantidad)));
		pedidoItems.save(item);
	}
}
