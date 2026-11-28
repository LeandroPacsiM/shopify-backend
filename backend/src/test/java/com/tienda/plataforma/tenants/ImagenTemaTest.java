package com.tienda.plataforma.tenants;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** V39: imágenes de la plantilla subidas por el dueño (sin URL). Solo
 * archivos, claves del editor, servido público con caché y borrar = volver
 * a la plantilla. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ImagenTemaTest {

	private static byte[] pngMinimo() {
		return new byte[] { (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00 };
	}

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

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("IT-" + tag);
		tienda.setSlug("it-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);
		Usuario owner = new Usuario();
		owner.setEmail("it-" + tag + "@example.com");
		owner.setPasswordHash("x");
		owner.setActivo(true);
		owner.setEmailVerificado(true);
		owner.setTotpHabilitado(false);
		owner.setIntentosFallidos(0);
		usuarios.save(owner);
		TiendaUsuario v = new TiendaUsuario();
		v.setTienda(tienda);
		v.setUsuario(owner);
		v.setRolTienda(TiendaUsuario.STORE_OWNER);
		vinculos.save(v);
		jwtOwner = jwtService.acceso(owner.getId(), java.util.List.of());
	}

	private MockMultipartFile png(String nombre) {
		return new MockMultipartFile("archivo", nombre, "image/png", pngMinimo());
	}

	@Test
	void subirServirYReemplazar() throws Exception {
		mvc.perform(multipart("/api/tienda/tienda/imagenes/banner", tienda.getId())
				.file(png("banner.png"))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.clave").value("banner"))
				.andExpect(jsonPath("$.url").isNotEmpty());

		// Servido público (la URL lleva ?v=, aquí se sirve por clave).
		mvc.perform(get("/api/storefront/{slug}/tema/imagenes/banner", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
						.content().contentType(MediaType.IMAGE_PNG));

		// Reemplazo: la misma clave se sobreescribe (una fila por tienda+clave).
		mvc.perform(multipart("/api/tienda/tienda/imagenes/banner", tienda.getId())
				.file(png("banner2.png"))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		// Quitar: la plantilla vuelve a mandar (404 público).
		mvc.perform(delete("/api/tienda/tienda/imagenes/banner")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNoContent());

		mvc.perform(get("/api/storefront/{slug}/tema/imagenes/banner", tienda.getSlug()))
				.andExpect(status().isNotFound());
	}

	@Test
	void logoYBannerActualizanLaTienda() throws Exception {
		mvc.perform(multipart("/api/tienda/tienda/imagenes/logo", tienda.getId())
				.file(png("logo.png"))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk());

		mvc.perform(get("/api/tienda/tienda")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.logoUrl").value(
						org.hamcrest.Matchers.containsString("/tema/imagenes/logo")));

		// Quitar el logo limpia también la columna de la tienda.
		mvc.perform(delete("/api/tienda/tienda/imagenes/logo")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNoContent());

		mvc.perform(get("/api/tienda/tienda")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.logoUrl").doesNotExist());
	}

	@Test
	void rechazaClaveDesconocidaMalArchivoYCrossTienda() throws Exception {
		// Clave fuera de la lista del editor.
		mvc.perform(multipart("/api/tienda/tienda/imagenes/cualquiera", tienda.getId())
				.file(png("x.png"))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isBadRequest());

		// Archivo que no es imagen (bytes mágicos).
		mvc.perform(multipart("/api/tienda/tienda/imagenes/banner", tienda.getId())
				.file(new MockMultipartFile("archivo", "malware.jpg", "image/jpeg",
						new byte[] { 0x4D, 0x5A, (byte) 0x90, 0x00 }))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isBadRequest());

		// Cruce de tiendas: el dueño de esta tienda con el slug de otra → 403
		// del filtro de tenant (no tiene vínculo con la otra).
		String tag = UUID.randomUUID().toString().substring(0, 8);
		Tienda otra = new Tienda();
		otra.setNombre("IT2-" + tag);
		otra.setSlug("it2-" + tag);
		otra.setActiva(true);
		tiendas.save(otra);
		Usuario dueno = new Usuario();
		dueno.setEmail("it2-" + tag + "@example.com");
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

		mvc.perform(multipart("/api/tienda/tienda/imagenes/banner", tienda.getId())
				.file(png("x.png"))
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", otra.getSlug()))
				.andExpect(status().isForbidden());
	}
}
