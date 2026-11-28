package com.tienda.plataforma.catalogo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.catalogo.entity.Producto;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** Producto editable + imágenes por URL, visibles en el storefront. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ProductoImagenTest {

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
	String jwtStaff;
	private final ObjectMapper json = new ObjectMapper();

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("P-" + tag);
		tienda.setSlug("p-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);
		jwtOwner = jwtVinculado("pio-" + tag, TiendaUsuario.STORE_OWNER);
		jwtStaff = jwtVinculado("pis-" + tag, TiendaUsuario.STAFF);
	}

	@Test
	void editarEImagenesLleganAlStorefront() throws Exception {
		Long productoId = crearProducto("Cafe Test", "pt-" + tienda.getSlug());

		mvc.perform(patch("/api/tienda/productos/{id}", productoId)
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"titulo\":\"Cafe Test Premium\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.titulo").value("Cafe Test Premium"));

		mvc.perform(patch("/api/tienda/productos/{id}", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{}"))
				.andExpect(status().isBadRequest());

		mvc.perform(post("/api/tienda/productos/{id}/imagenes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"url\":\"ftp://x/y.jpg\"}"))
				// Sin endpoint por URL (solo archivos): 405 método no permitido.
				.andExpect(status().isMethodNotAllowed());

		MvcResult img = mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", "cafe.jpg", "image/png", pngMinimo()))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn();
		long imagenId = json.readTree(img.getResponse().getContentAsString()).get("id").asLong();
		String urlCafe = json.readTree(img.getResponse().getContentAsString()).get("url").asText();

		mvc.perform(get("/api/tienda/productos/{id}/imagenes", productoId)
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1));

		mvc.perform(patch("/api/tienda/productos/{id}/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		mvc.perform(get("/api/storefront/{slug}/productos", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].imagenUrl").value(urlCafe));

		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"pt-" + tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imagenes.length()").value(1))
				.andExpect(jsonPath("$.imagenes[0].url").value(urlCafe));

		mvc.perform(delete("/api/tienda/productos/{id}/imagenes/{img}", productoId, imagenId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNoContent());

		mvc.perform(get("/api/tienda/productos/{id}/imagenes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(0));

		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"pt-" + tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imagenes.length()").value(1));

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"pt-" + tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imagenes.length()").value(0));
	}

	@Test
	void imagenDeOtraTiendaNoExiste() throws Exception {
		Long productoId = crearProducto("Otro", "po-" + tienda.getSlug());
		mvc.perform(delete("/api/tienda/productos/{id}/imagenes/{img}", productoId, 999999L)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNotFound());
	}

	@Test
	void subirArchivoOkYSirvePublico() throws Exception {
		Long productoId = crearProducto("Subido", "ps-" + tienda.getSlug());
		byte[] png = pngMinimo();

		MvcResult subido = mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", "cafe.png", "image/png", png))
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn();
		JsonNode n = json.readTree(subido.getResponse().getContentAsString());
		String url = n.get("url").asText();
		assertEquals("/api/storefront/" + tienda.getSlug() + "/imagenes/" + n.get("id").asLong(), url);

		mvc.perform(patch("/api/tienda/productos/{id}/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		mvc.perform(get("/api/storefront/{slug}/productos", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].imagenUrl").value(url));

		MvcResult segunda = mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", "segunda.png", "image/png", pngMinimo()))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn();
		long segundaId = json.readTree(segunda.getResponse().getContentAsString()).get("id").asLong();

		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"ps-" + tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imagenes.length()").value(1));

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/publicar", productoId)
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2));

		mvc.perform(get("/api/storefront/{slug}/productos", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].imagenUrl").value(url));

		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"ps-" + tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imagenes.length()").value(2))
				.andExpect(jsonPath("$.imagenes[1].id").value(segundaId));

		mvc.perform(get(url))
				.andExpect(status().isOk())
				.andExpect(content().contentType("image/png"))
				.andExpect(content().bytes(png));
	}

	@Test
	void subirRechazaTipoFalsoYPesada() throws Exception {
		Long productoId = crearProducto("Mala", "pm-" + tienda.getSlug());

		mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", "malware.jpg", "image/jpeg",
						new byte[] { 0x4D, 0x5A, (byte) 0x90, 0x00 }))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isBadRequest());

		byte[] pesada = new byte[2 * 1024 * 1024 + 1];
		byte[] firma = pngMinimo();
		System.arraycopy(firma, 0, pesada, 0, firma.length);
		mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", "grande.png", "image/png", pesada))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isBadRequest());
	}

	@Test
	void binarioDeOtraTiendaNoExisteYSinBinario404() throws Exception {
		Long productoId = crearProducto("Cruce", "pc-" + tienda.getSlug());
		MvcResult subido = mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", "cruce.webp", "image/webp", webpMinimo()))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn();
		long imagenId = json.readTree(subido.getResponse().getContentAsString()).get("id").asLong();

		Tienda otra = new Tienda();
		otra.setNombre("Otra-" + tienda.getSlug());
		otra.setSlug("otra-" + tienda.getSlug());
		otra.setActiva(true);
		tiendas.save(otra);

		mvc.perform(get("/api/storefront/{slug}/imagenes/{img}", otra.getSlug(), imagenId))
				.andExpect(status().isNotFound());
	}

	private static byte[] pngMinimo() {
		return new byte[] { (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00 };
	}

	private static byte[] webpMinimo() {
		return new byte[] { 0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50 };
	}

	@Test
	void subirConVarianteYExponeEnStorefront() throws Exception {
		Long productoId = crearProducto("ConVar", "pv-" + tienda.getSlug());
		long varianteId = crearVariante(productoId, "PV-V1");

		MvcResult subido = mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", "v1.png", "image/png", pngMinimo()))
				.param("varianteId", String.valueOf(varianteId))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.varianteId").value(varianteId))
				.andReturn();

		mvc.perform(patch("/api/tienda/productos/{id}/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"pv-" + tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imagenes.length()").value(1))
				.andExpect(jsonPath("$.imagenes[0].varianteId").value(varianteId));
	}

	@Test
	void subirConVarianteDeOtroProducto400() throws Exception {
		Long productoId = crearProducto("Uno", "pu-" + tienda.getSlug());
		Long otroId = crearProducto("Dos", "pd-" + tienda.getSlug());
		long varianteAjena = crearVariante(otroId, "PD-V1");

		mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", "ajena.png", "image/png", pngMinimo()))
				.param("varianteId", String.valueOf(varianteAjena))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isBadRequest());
	}

	@Test
	void asignarYDesasignarVariante() throws Exception {
		Long productoId = crearProducto("Asig", "pa-" + tienda.getSlug());
		long varianteId = crearVariante(productoId, "PA-V1");
		long imagenId = subirPng(productoId, "general.png");

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/{img}", productoId, imagenId)
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"varianteId\":" + varianteId + "}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.varianteId").value(varianteId));

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/{img}", productoId, imagenId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.varianteId").doesNotExist());

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/{img}", productoId, imagenId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"varianteId\":999999}"))
				.andExpect(status().isNotFound());
	}

	@Test
	void reordenarCambiaPortadaYExponeEnStorefront() throws Exception {
		Long productoId = crearProducto("Portada", "po-" + tienda.getSlug());
		long primeraId = subirPng(productoId, "primera.png");
		long segundaId = subirPng(productoId, "segunda.png");

		// V38: la portada es la primera por posición; reordenar la cambia.
		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/orden", productoId)
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"orden\":[" + segundaId + "," + primeraId + "]}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[?(@.id==" + primeraId + ")].esPortada").value(false))
				.andExpect(jsonPath("$[?(@.id==" + segundaId + ")].esPortada").value(true));

		mvc.perform(patch("/api/tienda/productos/{id}/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		MvcResult ficha = mvc.perform(get("/api/storefront/{slug}/productos", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn();
		String portada = json.readTree(ficha.getResponse().getContentAsString()).get(0)
				.get("imagenUrl").asText();
		assertEquals("/api/storefront/" + tienda.getSlug() + "/imagenes/" + segundaId, portada);
	}

	@Test
	void reordenarConListaIncompletaORepetidaDa400() throws Exception {
		Long productoId = crearProducto("SinPortada", "sp-" + tienda.getSlug());
		long primeraId = subirPng(productoId, "primera.png");
		long segundaId = subirPng(productoId, "segunda.png");

		// Sin la segunda imagen: el orden debe ser completo.
		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/orden", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"orden\":[" + primeraId + "]}"))
				.andExpect(status().isBadRequest());

		// Id repetido.
		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/orden", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"orden\":[" + primeraId + "," + primeraId + "," + segundaId + "]}"))
				.andExpect(status().isBadRequest());

		// Vacío.
		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/orden", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"orden\":[]}"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void cambiosEsperanPublicar() throws Exception {
		Long productoId = crearProducto("Stage", "st-" + tienda.getSlug());
		long varianteId = crearVariante(productoId, "ST-V1");
		long fotoA = postUrl(productoId, "https://ejemplo.com/a.jpg");
		long fotoB = postUrl(productoId, "https://ejemplo.com/b.jpg");

		mvc.perform(patch("/api/tienda/productos/{id}/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/{img}", productoId, fotoA)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"varianteId\":" + varianteId + "}"))
				.andExpect(status().isOk());

		// Reordenar deja fotoB primera (portada) en el borrador.
		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/orden", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"orden\":[" + fotoB + "," + fotoA + "]}"))
				.andExpect(status().isOk());

		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"st-" + tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imagenes.length()").value(2))
				.andExpect(jsonPath("$.imagenes[0].varianteId").doesNotExist());

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2));

		mvc.perform(get("/api/storefront/{slug}/productos/{p}", tienda.getSlug(),
				"st-" + tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.imagenes.length()").value(2))
				// fotoB quedó primera (portada, sin variante); fotoA conserva la suya.
				.andExpect(jsonPath("$.imagenes[0].varianteId").doesNotExist())
				.andExpect(jsonPath("$.imagenes[1].varianteId").value(varianteId));

		MvcResult cards = mvc.perform(get("/api/storefront/{slug}/productos", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn();
		// La portada es fotoB (subida binaria): su url servida termina en su id.
		assertEquals("/api/storefront/" + tienda.getSlug() + "/imagenes/" + fotoB,
				json.readTree(cards.getResponse().getContentAsString()).get(0).get("imagenUrl").asText());
	}

	@Test
	void quitarBorradorBorraDirectoYPublicarVacioOk() throws Exception {
		Long productoId = crearProducto("Qb", "qb-" + tienda.getSlug());
		long imagenId = subirPng(productoId, "tmp.png");

		mvc.perform(delete("/api/tienda/productos/{id}/imagenes/{img}", productoId, imagenId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNoContent());

		mvc.perform(get("/api/tienda/productos/{id}/imagenes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(0));

		mvc.perform(patch("/api/tienda/productos/{id}/imagenes/publicar", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(0));
	}

	private Long crearVariante(Long productoId, String sku) throws Exception {
		MvcResult r = mvc.perform(post("/api/tienda/productos/{id}/variantes", productoId)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"sku\":\"" + sku + "\",\"precio\":10}"))
				.andExpect(status().isOk())
				.andReturn();
		return json.readTree(r.getResponse().getContentAsString()).get("id").asLong();
	}

	private long postUrl(Long productoId, String url) throws Exception {
		// Sin endpoint por URL (solo archivos): simula la misma foto subida.
		return subirPng(productoId, "foto-" + UUID.randomUUID().toString().substring(0, 6) + ".png");
	}

	private long subirPng(Long productoId, String nombre) throws Exception {
		MvcResult r = mvc.perform(multipart("/api/tienda/productos/{id}/imagenes/archivo", productoId)
				.file(new MockMultipartFile("archivo", nombre, "image/png", pngMinimo()))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andReturn();
		return json.readTree(r.getResponse().getContentAsString()).get("id").asLong();
	}

	private Long crearProducto(String titulo, String slug) throws Exception {
		MvcResult r = mvc.perform(post("/api/tienda/productos")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"titulo\":\"" + titulo + "\",\"slug\":\"" + slug + "\"}"))
				.andExpect(status().isOk())
				.andReturn();
		JsonNode n = json.readTree(r.getResponse().getContentAsString());
		assertEquals(Producto.BORRADOR, n.get("estado").asText());
		return n.get("id").asLong();
	}

	private String jwtVinculado(String tag, String rol) {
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
		v.setRolTienda(rol);
		vinculos.save(v);
		return jwtService.acceso(u.getId(), List.of());
	}
}
