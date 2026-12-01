package com.tienda.plataforma.tenants;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** Configuración de tienda: GET cualquier miembro, PATCH solo owner. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class TiendaConfigTest {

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

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("Cfg " + tag);
		tienda.setSlug("cfg-" + tag);
		tienda.setDescripcion("Inicial");
		tienda.setActiva(true);
		tiendas.save(tienda);
		jwtOwner = jwtVinculado("cfgo-" + tag, TiendaUsuario.STORE_OWNER);
		jwtStaff = jwtVinculado("cfgs-" + tag, TiendaUsuario.STAFF);
	}

	@Test
	void leerYEditar() throws Exception {
		mvc.perform(get("/api/tienda/tienda")
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.slug").value(tienda.getSlug()))
				.andExpect(jsonPath("$.nombre").value("Cfg " + tienda.getSlug().substring(4)));

		mvc.perform(patch("/api/tienda/tienda")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"nombre\":\"Nuevo nombre\",\"descripcion\":\"Nueva desc\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.nombre").value("Nuevo nombre"))
				.andExpect(jsonPath("$.descripcion").value("Nueva desc"))
				.andExpect(jsonPath("$.slug").value(tienda.getSlug()));

		assertEquals("Nuevo nombre", tiendas.findById(tienda.getId()).orElseThrow().getNombre());
	}

	@Test
	void staffNoEditaYnadaVacioEs400() throws Exception {
		mvc.perform(patch("/api/tienda/tienda")
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"nombre\":\"Hack\"}"))
				.andExpect(status().isForbidden());

		mvc.perform(patch("/api/tienda/tienda")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{}"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void temaSoloOwnerYExigeJson() throws Exception {
		mvc.perform(get("/api/tienda/tienda/tema")
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.templateId").value("gummi"));

		mvc.perform(patch("/api/tienda/tienda/tema")
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"config\":\"{}\"}"))
				.andExpect(status().isForbidden());

		mvc.perform(patch("/api/tienda/tienda/tema")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"templateId\":\"otro\",\"config\":\"{}\"}"))
				.andExpect(status().isBadRequest());

		mvc.perform(patch("/api/tienda/tienda/tema")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"templateId\":\"indice\",\"config\":\"{}\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.templateId").value("indice"));

		mvc.perform(patch("/api/tienda/tienda/tema")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"config\":\"no-es-json\"}"))
				.andExpect(status().isBadRequest());

		mvc.perform(patch("/api/tienda/tienda/tema")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"config\":\"{\\\"hero\\\":{\\\"titulo\\\":\\\"Hola\\\"}}\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.temaConfig").value("{\"hero\":{\"titulo\":\"Hola\"}}"));

		assertEquals("{\"hero\":{\"titulo\":\"Hola\"}}",
				tiendas.findById(tienda.getId()).orElseThrow().getTemaConfig());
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
