package com.tienda.plataforma.venta;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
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
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** RF-CART-01: el carrito respeta el stock vendible (disponible − reservado,
 * todas las sedes) y expone el número en líneas y detalle del producto.
 * Falla temprano con 409 en vez de reventar en el checkout. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CarritoStockTest {

	@Autowired
	MockMvc mvc;
	@Autowired
	PlatformTransactionManager txManager;
	@Autowired
	TiendaRepository tiendas;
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
	UsuarioRepository usuarios;
	@Autowired
	TiendaUsuarioRepository tiendaUsuarios;

	Tienda tienda;
	ProductoVariante varianteControlada;
	ProductoVariante varianteLibre;
	ProductoVariante varianteAgotada;
	ObjectMapper json = new ObjectMapper();

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		new TransactionTemplate(txManager).executeWithoutResult(s -> {
			tienda = new Tienda();
			tienda.setNombre("CS-" + tag);
			tienda.setSlug("cs-" + tag);
			tienda.setActiva(true);
			tiendas.save(tienda);

			// Trigger V22: toda tienda necesita su store_owner.
			Usuario owner = new Usuario();
			owner.setEmail("cs-" + tag + "@example.com");
			owner.setPasswordHash("x");
			owner.setActivo(true);
			owner.setEmailVerificado(true);
			owner.setIntentosFallidos(0);
			usuarios.save(owner);
			TiendaUsuario vinculo = new TiendaUsuario();
			vinculo.setTienda(tienda);
			vinculo.setUsuario(owner);
			vinculo.setRolTienda(TiendaUsuario.STORE_OWNER);
			tiendaUsuarios.save(vinculo);

			Producto producto = new Producto();
			producto.setTienda(tienda);
			producto.setTitulo("Stock " + tag);
			producto.setSlug("stk-" + tag);
			producto.setEstado(Producto.ACTIVO);
			productos.save(producto);

			varianteControlada = nuevaVariante(producto, "SKU-C-" + tag, "30.00");
			varianteLibre = nuevaVariante(producto, "SKU-L-" + tag, "10.00");
			varianteAgotada = nuevaVariante(producto, "SKU-A-" + tag, "20.00");

			// Controlada: ficha con stock (vendible = disponible - reservado).
			ArticuloInventario articulo = new ArticuloInventario();
			articulo.setVariante(varianteControlada);
			articulo.setRequiereEnvio(true);
			articulo.setControlaStock(true);
			articulos.save(articulo);

			// Libre: opt-out explícito del dueño (controlaStock=false) → sin tope.
			ArticuloInventario articuloLibre = new ArticuloInventario();
			articuloLibre.setVariante(varianteLibre);
			articuloLibre.setRequiereEnvio(false);
			articuloLibre.setControlaStock(false);
			articulos.save(articuloLibre);

			// Sin ficha: nunca abastecida → agotada (estilo Shopify: nace qty 0).
			Ubicacion sede = new Ubicacion();
			sede.setTienda(tienda);
			sede.setNombre("Sede " + tag);
			ubicaciones.save(sede);

			NivelInventario nivel = new NivelInventario();
			nivel.setArticulo(articulo);
			nivel.setUbicacion(sede);
			nivel.setDisponible(7);
			nivel.setReservado(2); // vendible = 5
			niveles.save(nivel);
		});
	}

	@Test
	void noAgregaPorEncimaDelVendible() throws Exception {
		String token = tokenDeCarrito();
		agregar(token, varianteControlada.getId(), 6)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.mensaje").value("stock insuficiente: quedan 5"));

		// Hasta el tope exacto sí.
		agregar(token, varianteControlada.getId(), 5)
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.lineas[0].cantidad").value(5))
				.andExpect(jsonPath("$.lineas[0].vendible").value(5));
	}

	@Test
	void noActualizaPorEncimaDelVendible() throws Exception {
		String token = tokenDeCarrito();
		agregar(token, varianteControlada.getId(), 2).andExpect(status().isOk());

		mvc.perform(patch("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(),
				varianteControlada.getId())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"cantidad\":6}"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.mensaje").value("stock insuficiente: quedan 5"));

		mvc.perform(patch("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(),
				varianteControlada.getId())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"cantidad\":4}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.lineas[0].cantidad").value(4));
	}

	@Test
	void sinControlDeStockNoTieneTope() throws Exception {
		String token = tokenDeCarrito();
		agregar(token, varianteLibre.getId(), 50)
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.lineas[0].cantidad").value(50))
				.andExpect(jsonPath("$.lineas[0].vendible").doesNotExist());
	}

	@Test
	void varianteSinFichaDeInventarioEstaAgotada() throws Exception {
		String token = tokenDeCarrito();
		agregar(token, varianteAgotada.getId(), 1)
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.mensaje").value("stock insuficiente: quedan 0"));
	}

	@Test
	void detalleDelProductoExponeVendible() throws Exception {
		mvc.perform(get("/api/storefront/{slug}/productos/{slugProducto}",
				tienda.getSlug(), "stk-" + tienda.getSlug().substring(3)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.variantes.length()").value(3))
				// Orden por id: controlada, libre y agotada (orden de creación).
				.andExpect(jsonPath("$.variantes[0].id").value(varianteControlada.getId()))
				.andExpect(jsonPath("$.variantes[0].vendible").value(5))
				.andExpect(jsonPath("$.variantes[1].id").value(varianteLibre.getId()))
				.andExpect(jsonPath("$.variantes[1].vendible").value(org.hamcrest.Matchers.nullValue()))
				.andExpect(jsonPath("$.variantes[2].id").value(varianteAgotada.getId()))
				.andExpect(jsonPath("$.variantes[2].vendible").value(0));
	}

	// ---------- helpers ----------

	private ProductoVariante nuevaVariante(Producto producto, String sku, String precio) {
		ProductoVariante variante = new ProductoVariante();
		variante.setProducto(producto);
		variante.setSku(sku);
		variante.setPrecio(new BigDecimal(precio));
		variante.setActivo(true);
		return variantes.save(variante);
	}

	private String tokenDeCarrito() throws Exception {
		String body = mvc.perform(post("/api/storefront/{slug}/carrito", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.token").exists())
				.andReturn().getResponse().getContentAsString();
		return json.readTree(body).get("token").asText();
	}

	private org.springframework.test.web.servlet.ResultActions agregar(String token, Long varianteId,
			int cantidad) throws Exception {
		return mvc.perform(post("/api/storefront/{slug}/carrito/lineas", tienda.getSlug())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"varianteId\":" + varianteId + ",\"cantidad\":" + cantidad + "}"));
	}
}
