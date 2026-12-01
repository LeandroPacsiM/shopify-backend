package com.tienda.plataforma.catalogo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** RF-CAT (Nivel 2): la variante se edita (SKU, precio, costo, estado) con
 * titularidad por tienda y SKU único. Rollback al final. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class VarianteEdicionTest {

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

	Tienda tienda;
	String jwtOwner;
	private final ObjectMapper json = new ObjectMapper();

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("V-" + tag);
		tienda.setSlug("v-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);

		Usuario owner = nuevoUsuario("veo-" + tag);
		TiendaUsuario v = new TiendaUsuario();
		v.setTienda(tienda);
		v.setUsuario(owner);
		v.setRolTienda(TiendaUsuario.STORE_OWNER);
		vinculos.save(v);
		jwtOwner = jwtService.acceso(owner.getId(), List.of());
	}

	@Test
	void editarVariantePrecioCostoSkuYEstado() throws Exception {
		Long productoId = crearProducto("Cafe", "ve-" + tienda.getSlug());
		long varianteId = crearVariante(productoId, "SKU-VE", "29.90", null);

		// Precio + costo + desactivar, todo junto.
		mvc.perform(patch("/api/tienda/productos/{id}/variantes/{v}", productoId, varianteId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"precio\":39.90,\"costo\":17.94,\"activo\":false}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.precio").value(39.90))
				.andExpect(jsonPath("$.costo").value(17.94))
				.andExpect(jsonPath("$.activo").value(false));

		// SKU nuevo; repetirlo en otra variante choca.
		mvc.perform(patch("/api/tienda/productos/{id}/variantes/{v}", productoId, varianteId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"sku\":\"SKU-VE2\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.sku").value("SKU-VE2"));

		long otraId = crearVariante(productoId, "SKU-VE3", "10.00", null);
		mvc.perform(patch("/api/tienda/productos/{id}/variantes/{v}", productoId, otraId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"sku\":\"SKU-VE2\"}"))
				.andExpect(status().isConflict());

		// Negativos se rechazan por validación.
		mvc.perform(patch("/api/tienda/productos/{id}/variantes/{v}", productoId, varianteId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"costo\":-1}"))
				.andExpect(status().isBadRequest());

		// Variante de otra tienda: 404 (no cruza tenants).
		mvc.perform(patch("/api/tienda/productos/{id}/variantes/{v}", 999999L, varianteId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"precio\":1}"))
				.andExpect(status().isNotFound());
	}

	private Long crearProducto(String titulo, String slug) throws Exception {
		MvcResult r = mvc.perform(post("/api/tienda/productos")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"titulo\":\"" + titulo + "\",\"slug\":\"" + slug + "\"}"))
				.andExpect(status().isOk())
				.andReturn();
		return json.readTree(r.getResponse().getContentAsString()).get("id").asLong();
	}

	private long crearVariante(Long productoId, String sku, String precio, String costo)
			throws Exception {
		String cuerpo = "{\"sku\":\"" + sku + "\",\"precio\":" + precio
				+ (costo == null ? "" : ",\"costo\":" + costo) + "}";
		MvcResult r = mvc.perform(post("/api/tienda/productos/{id}/variantes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpo))
				.andExpect(status().isOk())
				.andReturn();
		return json.readTree(r.getResponse().getContentAsString()).get("id").asLong();
	}

	private Usuario nuevoUsuario(String tag) {
		Usuario u = new Usuario();
		u.setEmail(tag + "@example.com");
		u.setPasswordHash("x");
		u.setActivo(true);
		u.setEmailVerificado(true);
		u.setIntentosFallidos(0);
		return usuarios.save(u);
	}
}
