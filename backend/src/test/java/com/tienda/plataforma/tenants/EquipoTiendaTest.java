package com.tienda.plataforma.tenants;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** RF-ADMIN-04: solo el owner gestiona el equipo (invita como staff). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class EquipoTiendaTest {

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
	Usuario owner;
	Usuario futuro;
	String jwtOwner;
	String jwtStaff;

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("E-" + tag);
		tienda.setSlug("e-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);

		owner = nuevoUsuario("eow-" + tag);
		vincular(owner, TiendaUsuario.STORE_OWNER);
		jwtOwner = jwtService.acceso(owner.getId(), List.of());

		Usuario staff = nuevoUsuario("eo-" + tag);
		vincular(staff, TiendaUsuario.STAFF);
		jwtStaff = jwtService.acceso(staff.getId(), List.of());

		futuro = nuevoUsuario("ef-" + tag);
	}

	@Test
	void ownerAgregaCambiaYRevoca() throws Exception {
		String base = "/api/tienda/usuarios";
		mvc.perform(post(base)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + futuro.getEmail() + "\",\"rol\":\"staff\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.rol").value("staff"));
		mvc.perform(post(base)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + futuro.getEmail() + "\",\"rol\":\"staff\"}"))
				.andExpect(status().isConflict());

		// Solo staff disponible: pedir otro rol es 409.
		mvc.perform(patch(base + "/{id}/rol", futuro.getId())
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"rol\":\"admin\"}"))
				.andExpect(status().isConflict());

		mvc.perform(get(base)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(3));

		mvc.perform(delete(base + "/{id}", futuro.getId())
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNoContent());
		mvc.perform(delete(base + "/{id}", futuro.getId())
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNotFound());
	}

	@Test
	void staffNoGestionaEquipo() throws Exception {
		String base = "/api/tienda/usuarios";
		mvc.perform(get(base)
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isForbidden());
		mvc.perform(post(base)
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + futuro.getEmail() + "\",\"rol\":\"staff\"}"))
				.andExpect(status().isForbidden());
		mvc.perform(patch(base + "/{id}/rol", owner.getId())
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"rol\":\"staff\"}"))
				.andExpect(status().isForbidden());
		mvc.perform(delete(base + "/{id}", owner.getId())
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isForbidden());
	}

	private void vincular(Usuario usuario, String rol) {
		TiendaUsuario v = new TiendaUsuario();
		v.setTienda(tienda);
		v.setUsuario(usuario);
		v.setRolTienda(rol);
		vinculos.save(v);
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
