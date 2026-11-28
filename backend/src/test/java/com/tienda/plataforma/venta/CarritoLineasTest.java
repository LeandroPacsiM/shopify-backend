package com.tienda.plataforma.venta;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tienda.plataforma.catalogo.entity.Producto;
import com.tienda.plataforma.catalogo.entity.ProductoVariante;
import com.tienda.plataforma.catalogo.repository.ProductoRepository;
import com.tienda.plataforma.catalogo.repository.ProductoVarianteRepository;
import com.tienda.plataforma.inventario.entity.ArticuloInventario;
import com.tienda.plataforma.inventario.repository.ArticuloInventarioRepository;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;
import com.tienda.plataforma.venta.entity.Carrito;
import com.tienda.plataforma.venta.repository.CarritoRepository;

/** Bolsa editable: PATCH cantidad y DELETE línea, sin fuga entre tiendas. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CarritoLineasTest {

	@Autowired
	MockMvc mvc;
	@Autowired
	PlatformTransactionManager txManager;
	@Autowired
	TiendaRepository tiendas;
	@Autowired
	TiendaUsuarioRepository vinculos;
	@Autowired
	com.tienda.plataforma.auth.repository.UsuarioRepository usuarios;
	@Autowired
	ProductoRepository productos;
	@Autowired
	ProductoVarianteRepository variantes;
	@Autowired
	ArticuloInventarioRepository articulos;
	@Autowired
	CarritoRepository carritos;

	Tienda tienda;
	Tienda otra;
	ProductoVariante variante;
	ProductoVariante variante2;
	ProductoVariante ajena;
	ObjectMapper json = new ObjectMapper();

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		new TransactionTemplate(txManager).executeWithoutResult(s -> {
			tienda = nuevaTienda("T-" + tag, "t-" + tag, "to-" + tag);
			Producto p = nuevoProducto(tienda, "Goma " + tag, "gom-" + tag);
			variante = nuevaVariante(p, "SKU-" + tag, "50.00");
			variante2 = nuevaVariante(p, "SKU2-" + tag, "30.00");

			otra = nuevaTienda("O-" + tag, "o-" + tag, "oo-" + tag);
			ajena = nuevaVariante(nuevoProducto(otra, "Ajeno " + tag, "aje-" + tag), "SKU-O-" + tag, "10.00");

			// Esta clase prueba mecánica de líneas, no stock: opt-out explícito
			// (con la regla estilo Shopify, variante sin ficha está agotada).
			for (ProductoVariante v : List.of(variante, variante2, ajena)) {
				ArticuloInventario ficha = new ArticuloInventario();
				ficha.setVariante(v);
				ficha.setRequiereEnvio(false);
				ficha.setControlaStock(false);
				articulos.save(ficha);
			}
		});
	}

	@Test
	void editarYQuitarLinea() throws Exception {
		String token = tokenDeCarrito();

		agregar(token, variante.getId(), 2);
		mvc.perform(patch("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(), variante.getId())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"cantidad\":5}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.lineas.length()").value(1))
				// El carrito muestra el NOMBRE del producto, nunca el SKU solo.
				.andExpect(jsonPath("$.lineas[0].productoTitulo")
						.value(org.hamcrest.Matchers.startsWith("Goma ")))
				.andExpect(jsonPath("$.lineas[0].varianteId").value(variante.getId()))
				.andExpect(jsonPath("$.lineas[0].cantidad").value(5));

		// Cantidad inválida.
		mvc.perform(patch("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(), variante.getId())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"cantidad\":0}"))
				.andExpect(status().isBadRequest());

		// Variante que no está en el carrito.
		mvc.perform(patch("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(), ajena.getId())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"cantidad\":1}"))
				.andExpect(status().isNotFound());

		// Slug de otra tienda con el mismo token: no cruza.
		mvc.perform(patch("/api/storefront/{slug}/carrito/lineas/{v}", otra.getSlug(), variante.getId())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"cantidad\":1}"))
				.andExpect(status().isNotFound());

		mvc.perform(delete("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(), variante.getId())
				.header("X-Carrito-Token", token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.lineas.length()").value(0));

		mvc.perform(delete("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(), variante.getId())
				.header("X-Carrito-Token", token))
				.andExpect(status().isNotFound());
	}

	@Test
	void ordenEstableAlEditarCantidad() throws Exception {
		String token = tokenDeCarrito();
		agregar(token, variante.getId(), 1);
		agregar(token, variante2.getId(), 1);

		mvc.perform(patch("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(), variante.getId())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"cantidad\":5}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.lineas.length()").value(2))
				.andExpect(jsonPath("$.lineas[0].varianteId").value(variante.getId()))
				.andExpect(jsonPath("$.lineas[0].cantidad").value(5))
				.andExpect(jsonPath("$.lineas[1].varianteId").value(variante2.getId()))
				.andExpect(jsonPath("$.lineas[1].cantidad").value(1));
	}

	@Test
	void sinTokenEs400() throws Exception {		mvc.perform(patch("/api/storefront/{slug}/carrito/lineas/{v}", tienda.getSlug(), 1L)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"cantidad\":1}"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void tokenConvertidoSeIgnoraYCreaCarritoActivo() throws Exception {
		String token = tokenDeCarrito();
		agregar(token, variante.getId(), 1);

		// El carrito quedó CONVERTIDO al confirmar su pedido: el token ya es historia.
		new TransactionTemplate(txManager).executeWithoutResult(s -> {
			Carrito carrito = carritos.findByToken(token).orElseThrow();
			carrito.setEstado(Carrito.CONVERTIDO);
			carritos.save(carrito);
		});

		String body = mvc.perform(post("/api/storefront/{slug}/carrito", tienda.getSlug())
				.header("X-Carrito-Token", token))
				.andExpect(status().isOk())
				.andReturn().getResponse().getContentAsString();
		String tokenNuevo = json.readTree(body).get("token").asText();
		assertFalse(tokenNuevo.equals(token), "debe entregar un carrito nuevo, no el convertido");

		// El carrito nuevo acepta líneas (antes: 409 "carrito no activo").
		mvc.perform(post("/api/storefront/{slug}/carrito/lineas", tienda.getSlug())
				.header("X-Carrito-Token", tokenNuevo)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"varianteId\":" + variante.getId() + ",\"cantidad\":1}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.lineas.length()").value(1));
	}

	private String tokenDeCarrito() throws Exception {
		String body = mvc.perform(post("/api/storefront/{slug}/carrito", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.token").exists())
				.andReturn().getResponse().getContentAsString();
		return json.readTree(body).get("token").asText();
	}

	private void agregar(String token, Long varianteId, int cantidad) throws Exception {
		mvc.perform(post("/api/storefront/{slug}/carrito/lineas", tienda.getSlug())
				.header("X-Carrito-Token", token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"varianteId\":" + varianteId + ",\"cantidad\":" + cantidad + "}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.lineas[0].cantidad").value(cantidad));
	}

	private Tienda nuevaTienda(String nombre, String slug, String tagDueno) {
		Tienda t = new Tienda();
		t.setNombre(nombre);
		t.setSlug(slug);
		t.setActiva(true);
		tiendas.save(t);
		com.tienda.plataforma.auth.entity.Usuario dueno =
				new com.tienda.plataforma.auth.entity.Usuario();
		dueno.setEmail(tagDueno + "@example.com");
		dueno.setPasswordHash("x");
		dueno.setActivo(true);
		dueno.setEmailVerificado(true);
		dueno.setIntentosFallidos(0);
		usuarios.save(dueno);
		TiendaUsuario v = new TiendaUsuario();
		v.setTienda(t);
		v.setUsuario(dueno);
		v.setRolTienda(TiendaUsuario.STORE_OWNER);
		vinculos.save(v);
		return t;
	}

	private Producto nuevoProducto(Tienda tienda, String titulo, String slug) {
		Producto p = new Producto();
		p.setTienda(tienda);
		p.setTitulo(titulo);
		p.setSlug(slug);
		p.setEstado(Producto.ACTIVO);
		return productos.save(p);
	}

	private ProductoVariante nuevaVariante(Producto producto, String sku, String precio) {
		ProductoVariante v = new ProductoVariante();
		v.setProducto(producto);
		v.setSku(sku);
		v.setPrecio(new BigDecimal(precio));
		v.setActivo(true);
		return variantes.save(v);
	}
}
