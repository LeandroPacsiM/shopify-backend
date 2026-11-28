package com.tienda.plataforma.venta;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** Alta de métodos de envío: solo owner; el público los ve si están activos. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class MetodoEnvioAdminTest {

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
		tienda.setNombre("ME-" + tag);
		tienda.setSlug("me-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);
		jwtOwner = jwtVinculado("meo-" + tag, TiendaUsuario.STORE_OWNER);
		jwtStaff = jwtVinculado("mes-" + tag, TiendaUsuario.STAFF);
	}

	@Test
	void ownerCreaYPublicoLoVe() throws Exception {
		mvc.perform(post("/api/tienda/envios/metodos")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"nombre\":\"Estándar\",\"precio\":9.90}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.nombre").value("Estándar"))
				.andExpect(jsonPath("$.precio").value(9.90));

		mvc.perform(get("/api/storefront/{slug}/envios", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].nombre").value("Estándar"));
	}

	@Test
	void staffNoCreaYValidacionEs400() throws Exception {
		mvc.perform(post("/api/tienda/envios/metodos")
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"nombre\":\"X\",\"precio\":1}"))
				.andExpect(status().isForbidden());

		mvc.perform(post("/api/tienda/envios/metodos")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"nombre\":\"\",\"precio\":-1}"))
				.andExpect(status().isBadRequest());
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
