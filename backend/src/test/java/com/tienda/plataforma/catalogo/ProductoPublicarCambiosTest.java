package com.tienda.plataforma.catalogo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.catalogo.entity.ProductoVariante;
import com.tienda.plataforma.catalogo.repository.ProductoVarianteRepository;
import com.tienda.plataforma.inventario.entity.ArticuloInventario;
import com.tienda.plataforma.inventario.repository.ArticuloInventarioRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Cliente;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;
import com.tienda.plataforma.venta.entity.Pedido;
import com.tienda.plataforma.venta.entity.PedidoItem;
import com.tienda.plataforma.venta.repository.PedidoItemRepository;
import com.tienda.plataforma.venta.repository.PedidoRepository;

/**
 * Publicar-cambios de toda la página (V37): lo editado queda en borrador y
 * solo sale a la tienda con Publicar. Publicar el producto arrastra todo.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ProductoPublicarCambiosTest {

	@Autowired
	MockMvc mvc;
	@Autowired
	JwtService jwtService;
	@Autowired
	UsuarioRepository usuarios;
	@Autowired
	TiendaRepository tiendas;
	@Autowired
	TiendaUsuarioRepository vinculos;
	@Autowired
	ProductoVarianteRepository variantes;
	@Autowired
	ArticuloInventarioRepository articulos;
	@Autowired
	com.tienda.plataforma.inventario.repository.UbicacionRepository ubicaciones;
	@Autowired
	com.tienda.plataforma.inventario.repository.NivelInventarioRepository niveles;
	@Autowired
	ClienteRepository clientes;
	@Autowired
	PedidoRepository pedidoRepository;
	@Autowired
	PedidoItemRepository pedidoItems;

	Tienda tienda;
	String jwtOwner;
	private final ObjectMapper json = new ObjectMapper();

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("PC-" + tag);
		tienda.setSlug("pc-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);
		jwtOwner = jwtVinculado("pco-" + tag);
	}

	@Test
	void despublicarPasaABorradorYDesapareceDeLaTienda() throws Exception {
		long productoId = crearProducto("Despub", "dp-" + tienda.getSlug());
		publicar(productoId);

		mvc.perform(patch("/api/tienda/productos/{id}/despublicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.estado").value("borrador"));

		// Ya no está en la tienda (el storefront lista solo ACTIVO).
		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"dp-" + tienda.getSlug()))
				.andExpect(status().isNotFound());

		// Un borrador no puede despublicarse otra vez.
		mvc.perform(patch("/api/tienda/productos/{id}/despublicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isConflict());
	}

	@Test
	void despublicarDeOtraTiendaDa404() throws Exception {
		long productoId = crearProducto("DespubX", "dx-" + tienda.getSlug());
		publicar(productoId);

		String tag = UUID.randomUUID().toString().substring(0, 8);
		Tienda otra = new Tienda();
		otra.setNombre("DP-" + tag);
		otra.setSlug("dp-" + tag);
		otra.setActiva(true);
		tiendas.save(otra);
		Usuario dueno = new Usuario();
		dueno.setEmail("dp-" + tag + "@example.com");
		dueno.setPasswordHash("x");
		dueno.setActivo(true);
		dueno.setEmailVerificado(true);
		dueno.setTotpHabilitado(false);
		dueno.setIntentosFallidos(0);
		usuarios.save(dueno);
		TiendaUsuario v = new TiendaUsuario();
		v.setTienda(otra);
		v.setUsuario(dueno);
		v.setRolTienda(TiendaUsuario.STORE_OWNER);
		vinculos.save(v);

		mvc.perform(patch("/api/tienda/productos/{id}/despublicar", productoId)
				.header("Authorization", "Bearer " + jwtService.acceso(dueno.getId(), List.of()))
				.header("X-Tienda-Slug", otra.getSlug()))
				.andExpect(status().isNotFound());
	}

	@Test
	void eliminarSinHistorialBorraYConPedidosSeRechaza() throws Exception {
		long productoId = crearProducto("Eliminable", "el-" + tienda.getSlug());

		// Sin pedidos: se elimina y desaparece del listado.
		mvc.perform(delete("/api/tienda/productos/{id}", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNoContent());

		mvc.perform(get("/api/tienda/productos/{id}", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNotFound());
	}

	@Test
	void eliminarConPedidosDa409YSugiereArchivar() throws Exception {
		Long productoId = crearProducto("ConPedidos", "ep-" + tienda.getSlug());
		long varianteId = crearVariante(productoId, "EP-V1", 10);
		publicar(productoId);
		// Venta real: pedido con un item de esta variante (con historial).
		comprar(varianteId);

		mvc.perform(delete("/api/tienda/productos/{id}", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.mensaje").value(
						"el producto tiene pedidos asociados: no se puede eliminar, archívalo"));
	}

	@Test
	void eliminarDeOtraTiendaDa404() throws Exception {
		long productoId = crearProducto("Ajeno", "ej-" + tienda.getSlug());
		String tag = UUID.randomUUID().toString().substring(0, 8);
		Tienda otra = new Tienda();
		otra.setNombre("EJ-" + tag);
		otra.setSlug("ej2-" + tag);
		otra.setActiva(true);
		tiendas.save(otra);
		Usuario dueno = new Usuario();
		dueno.setEmail("ej-" + tag + "@example.com");
		dueno.setPasswordHash("x");
		dueno.setActivo(true);
		dueno.setEmailVerificado(true);
		dueno.setTotpHabilitado(false);
		dueno.setIntentosFallidos(0);
		usuarios.save(dueno);
		TiendaUsuario v = new TiendaUsuario();
		v.setTienda(otra);
		v.setUsuario(dueno);
		v.setRolTienda(TiendaUsuario.STORE_OWNER);
		vinculos.save(v);

		mvc.perform(delete("/api/tienda/productos/{id}", productoId)
				.header("Authorization", "Bearer " + jwtService.acceso(dueno.getId(), List.of()))
				.header("X-Tienda-Slug", otra.getSlug()))
				.andExpect(status().isNotFound());
	}

	@Test
	void varianteSinSkuGeneraSkuAutomaticoConsecutivo() throws Exception {
		Long productoId = crearProducto("Zapatilla Deportiva", "zs-" + tienda.getSlug());

		// Primera variante sin SKU: ZAP-1.
		mvc.perform(post("/api/tienda/productos/{id}/variantes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"precio\":89.90}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.sku").value("ZAP-1"));

		// Segunda sin SKU: ZAP-2.
		mvc.perform(post("/api/tienda/productos/{id}/variantes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"precio\":89.90}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.sku").value("ZAP-2"));

		// Con un ZAP-4 manual, la siguiente auto salta el hueco: ZAP-3 (libre).
		mvc.perform(post("/api/tienda/productos/{id}/variantes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"sku\":\"ZAP-4\",\"precio\":99.90}"))
				.andExpect(status().isOk());
		mvc.perform(post("/api/tienda/productos/{id}/variantes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"precio\":89.90}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.sku").value("ZAP-3"));
	}

	@Test
	void listadoExponeInventarioReal() throws Exception {
		// Producto SIN variantes: inventario null (el front pinta "—").
		long sinVariantes = crearProducto("SinVar", "sv-" + tienda.getSlug());
		// Producto CON variante sin seguimiento: null también ("—").
		long productoId = crearProducto("ConVar", "cv-" + tienda.getSlug());
		crearVariante(productoId, "CV-V1", 10);

		MvcResult r = mvc.perform(get("/api/tienda/productos")
				.param("estado", "borrador")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn();
		com.fasterxml.jackson.databind.JsonNode lista = json.readTree(r.getResponse().getContentAsString());
		for (com.fasterxml.jackson.databind.JsonNode p : lista) {
			long id = p.get("id").asLong();
			if (id == sinVariantes || id == productoId) {
				org.junit.jupiter.api.Assertions.assertTrue(
						p.get("inventario") == null || p.get("inventario").isNull(),
						"el producto " + id + " no debe exponer inventario");
			}
		}

		// Con ficha que controla stock + nivel 5: inventario = 5.
		long productoId2 = crearProducto("ConStock", "cs2-" + tienda.getSlug());
		long varianteId = crearVariante(productoId2, "CS2-V1", 10);
		ArticuloInventario ficha = articulos.findByVarianteId(varianteId).orElseThrow();
		ficha.setControlaStock(true);
		articulos.save(ficha);
		com.tienda.plataforma.inventario.entity.Ubicacion sede = new com.tienda.plataforma.inventario.entity.Ubicacion();
		sede.setTienda(tienda);
		sede.setNombre("Sede " + UUID.randomUUID().toString().substring(0, 6));
		sede.setActivo(true);
		ubicaciones.save(sede);
		com.tienda.plataforma.inventario.entity.NivelInventario nivel = new com.tienda.plataforma.inventario.entity.NivelInventario();
		nivel.setArticulo(ficha);
		nivel.setUbicacion(sede);
		nivel.setDisponible(5);
		niveles.save(nivel);

		// Publico el producto para que aparezca en el listado por defecto.
		publicar(productoId2);

		mvc.perform(get("/api/tienda/productos")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[?(@.id==" + productoId2 + ")].inventario").value(org.hamcrest.Matchers.hasItem(5)));
	}

	@Test
	void tituloEsperaPublicar() throws Exception {
		long productoId = crearProducto("Tit Uno", "pt-" + tienda.getSlug());
		long varianteId = crearVariante(productoId, "TU-V1", 10);
		publicar(productoId);

		mvc.perform(patch("/api/tienda/productos/{id}", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"titulo\":\"Tit Dos\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.titulo").value("Tit Dos"));

		mvc.perform(get("/api/tienda/productos/{id}", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.titulo").value("Tit Dos"))
				.andExpect(jsonPath("$.tituloPublicado").value("Tit Uno"));

		ficha("pt-" + tienda.getSlug(), "$.titulo", "Tit Uno");

		mvc.perform(patch("/api/tienda/productos/{id}/publicar-cambios", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		ficha("pt-" + tienda.getSlug(), "$.titulo", "Tit Dos");
	}

	@Test
	void varianteNuevaNoSeVendeHastaPublicar() throws Exception {
		long productoId = crearProducto("ConVar", "pv-" + tienda.getSlug());
		crearVariante(productoId, "PV-V1", 10);
		publicar(productoId);

		long nuevaId = crearVariante(productoId, "PV-V2", 20);
		fichaLong("pv-" + tienda.getSlug(), "$.variantes.length()", 1);

		String token = tokenDeCarrito();
		mvc.perform(post("/api/storefront/{slug}/carrito/lineas", tienda.getSlug())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"varianteId\":" + nuevaId + ",\"cantidad\":1}"))
				.andExpect(status().isConflict());

		mvc.perform(patch("/api/tienda/productos/{id}/publicar-cambios", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		fichaLong("pv-" + tienda.getSlug(), "$.variantes.length()", 2);

		mvc.perform(post("/api/storefront/{slug}/carrito/lineas", tienda.getSlug())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"varianteId\":" + nuevaId + ",\"cantidad\":1}"))
				.andExpect(status().isOk());
	}

	@Test
	void precioEditadoEsperaPublicar() throws Exception {
		long productoId = crearProducto("Precio", "pp-" + tienda.getSlug());
		long varianteId = crearVariante(productoId, "PP-V1", 10);
		publicar(productoId);

		mvc.perform(patch("/api/tienda/productos/{id}/variantes/{v}", productoId, varianteId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"precio\":99}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.precio").value(99))
				.andExpect(jsonPath("$.precioPublicado").value(10));

		ficha("pp-" + tienda.getSlug(), "$.variantes[0].precio", 10);

		mvc.perform(patch("/api/tienda/productos/{id}/publicar-cambios", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		ficha("pp-" + tienda.getSlug(), "$.variantes[0].precio", 99);
	}

	private void ficha(String slugProducto, String path, Object valor) throws Exception {
		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(), slugProducto))
				.andExpect(status().isOk())
				.andExpect(jsonPath(path).value(valor));
	}

	private void fichaLong(String slugProducto, String path, long valor) throws Exception {
		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(), slugProducto))
				.andExpect(status().isOk())
				.andExpect(jsonPath(path).value(valor));
	}

	private long crearProducto(String titulo, String slug) throws Exception {
		MvcResult r = mvc.perform(post("/api/tienda/productos")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"titulo\":\"" + titulo + "\",\"slug\":\"" + slug + "\"}"))
				.andExpect(status().isOk())
				.andReturn();
		return json.readTree(r.getResponse().getContentAsString()).get("id").asLong();
	}

	/** Venta real: pedido pagado con un item de la variante (historial). */
	private void comprar(long varianteId) {
		ProductoVariante variante = variantes.findById(varianteId).orElseThrow();
		Tienda tiendaDe = variante.getProducto().getTienda();
		String tag = UUID.randomUUID().toString().substring(0, 8);
		Usuario u = new Usuario();
		u.setEmail("ped-" + tag + "@example.com");
		u.setPasswordHash("x");
		u.setActivo(true);
		u.setEmailVerificado(true);
		u.setTotpHabilitado(false);
		u.setIntentosFallidos(0);
		usuarios.save(u);
		Cliente cliente = new Cliente();
		cliente.setTienda(tiendaDe);
		cliente.setEmail(u.getEmail());
		cliente.setAceptaMarketing(false);
		clientes.save(cliente);

		Pedido pedido = new Pedido();
		pedido.setTienda(tiendaDe);
		pedido.setCliente(cliente);
		pedido.setNumeroPedido("T000-ELIM-" + tag);
		pedido.setEstado("pagado");
		pedido.setSubtotal(new BigDecimal("10.00"));
		pedido.setTotal(new BigDecimal("10.00"));
		pedido.setRealizadoEn(java.time.Instant.now());
		pedidoRepository.save(pedido);

		PedidoItem item = new PedidoItem();
		item.setPedido(pedido);
		item.setVariante(variante);
		item.setProductoTitulo(variante.getProducto().getTitulo());
		item.setCantidad(1);
		item.setPrecioUnitario(new BigDecimal("10.00"));
		item.setPrecioTotal(new BigDecimal("10.00"));
		pedidoItems.save(item);
	}

	private long crearVariante(Long productoId, String sku, int precio) throws Exception {
		MvcResult r = mvc.perform(post("/api/tienda/productos/{id}/variantes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"sku\":\"" + sku + "\",\"precio\":" + precio + "}"))
				.andExpect(status().isOk())
				.andReturn();
		long varianteId = json.readTree(r.getResponse().getContentAsString()).get("id").asLong();
		// Esta clase prueba staging de publicación, no stock: opt-out explícito
		// (con la regla estilo Shopify, variante sin ficha está agotada).
		ArticuloInventario ficha = new ArticuloInventario();
		ficha.setVariante(variantes.findById(varianteId).orElseThrow());
		ficha.setRequiereEnvio(false);
		ficha.setControlaStock(false);
		articulos.save(ficha);
		return varianteId;
	}

	private void publicar(Long productoId) throws Exception {
		mvc.perform(patch("/api/tienda/productos/{id}/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());
	}

	private String tokenDeCarrito() throws Exception {
		String body = mvc.perform(post("/api/storefront/{slug}/carrito", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn().getResponse().getContentAsString();
		return json.readTree(body).get("token").asText();
	}

	private String jwtVinculado(String tag) {
		Usuario u = new Usuario();
		u.setEmail(tag + "@example.com");
		u.setPasswordHash("x");
		u.setActivo(true);
		u.setEmailVerificado(true);
		u.setIntentosFallidos(0);
		usuarios.save(u);
		TiendaUsuario v = new TiendaUsuario();
		v.setTienda(tienda);
		v.setUsuario(u);
		v.setRolTienda(TiendaUsuario.STORE_OWNER);
		vinculos.save(v);
		return jwtService.acceso(u.getId(), List.of());
	}
}
