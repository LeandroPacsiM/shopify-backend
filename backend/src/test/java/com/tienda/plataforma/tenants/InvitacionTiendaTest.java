package com.tienda.plataforma.tenants;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tienda.plataforma.auth.dto.InvitacionCreadaResponse;
import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaInvitacion;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaInvitacionRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** Fase 4: solo el owner invita (staff); buzón por email; aceptar crea el vínculo. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class InvitacionTiendaTest {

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
	TiendaInvitacionRepository invitaciones;

	private final ObjectMapper json = new ObjectMapper();

	Tienda tienda;
	Usuario owner;
	Usuario staffTienda;
	Usuario invitado;
	String jwtOwner;
	String jwtStaff;
	String jwtInvitado;

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("I-" + tag);
		tienda.setSlug("i-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);

		owner = nuevoUsuario("iow-" + tag);
		vincular(owner, TiendaUsuario.STORE_OWNER);
		jwtOwner = jwtService.acceso(owner.getId(), List.of());

		staffTienda = nuevoUsuario("ist-" + tag);
		vincular(staffTienda, TiendaUsuario.STAFF);
		jwtStaff = jwtService.acceso(staffTienda.getId(), List.of());

		invitado = nuevoUsuario("inv-" + tag);
		jwtInvitado = jwtService.acceso(invitado.getId(), List.of());
	}

	@Test
	void ownerInvitaYListayRevoca() throws Exception {
		MvcResult creada = mvc.perform(post("/api/tienda/invitaciones")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + invitado.getEmail() + "\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.estado").value("pendiente"))
				.andExpect(jsonPath("$.token").isString())
				.andExpect(jsonPath("$.aceptarUrl").isString())
				.andReturn();
		Long id = json.readValue(creada.getResponse().getContentAsString(),
				InvitacionCreadaResponse.class).id();

		// Pendiente duplicada: 409. Miembro existente: 409.
		mvc.perform(post("/api/tienda/invitaciones")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + invitado.getEmail() + "\"}"))
				.andExpect(status().isConflict());

		mvc.perform(get("/api/tienda/invitaciones")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1));

		mvc.perform(delete("/api/tienda/invitaciones/{id}", id)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNoContent());
		assertEquals(TiendaInvitacion.REVOCADA,
				invitaciones.findById(id).orElseThrow().getEstado());
		// Revocar dos veces: 409.
		mvc.perform(delete("/api/tienda/invitaciones/{id}", id)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isConflict());
	}

	@Test
	void staffNoInvita() throws Exception {
		mvc.perform(post("/api/tienda/invitaciones")
				.header("Authorization", "Bearer " + jwtStaff)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"otro-" + UUID.randomUUID() + "@example.com\"}"))
				.andExpect(status().isForbidden());
	}

	@Test
	void buzonYAceptarCreaVinculoStaff() throws Exception {
		invitarComoOwner(invitado.getEmail());
		Long id = invitaciones
				.findByEmailAndEstadoOrderByCreadoEnDesc(invitado.getEmail(),
						TiendaInvitacion.PENDIENTE)
				.get(0).getId();

		// El invitado ve su buzón con la tienda.
		mvc.perform(get("/auth/invitaciones/recibidas")
				.header("Authorization", "Bearer " + jwtInvitado))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].tiendaSlug").value(tienda.getSlug()));

		// Otro usuario no la ve ni la puede aceptar.
		Usuario ajeno = nuevoUsuario("aje-" + UUID.randomUUID().toString().substring(0, 8));
		String jwtAjeno = jwtService.acceso(ajeno.getId(), List.of());
		mvc.perform(get("/auth/invitaciones/recibidas")
				.header("Authorization", "Bearer " + jwtAjeno))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(0));
		mvc.perform(post("/auth/invitaciones/{id}/aceptar", id)
				.header("Authorization", "Bearer " + jwtAjeno))
				.andExpect(status().isForbidden());

		// Aceptar crea el vínculo staff.
		mvc.perform(post("/auth/invitaciones/{id}/aceptar", id)
				.header("Authorization", "Bearer " + jwtInvitado))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.estado").value("aceptada"));
		assertTrue(vinculos.findByTiendaIdAndUsuarioId(tienda.getId(), invitado.getId())
				.map(v -> TiendaUsuario.STAFF.equals(v.getRolTienda())).orElse(false));
		// Buzón queda vacío y re-aceptar es 409.
		mvc.perform(get("/auth/invitaciones/recibidas")
				.header("Authorization", "Bearer " + jwtInvitado))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(0));
		mvc.perform(post("/auth/invitaciones/{id}/aceptar", id)
				.header("Authorization", "Bearer " + jwtInvitado))
				.andExpect(status().isConflict());
	}

	@Test
	void rechazarCierraSinVinculo() throws Exception {
		invitarComoOwner(invitado.getEmail());
		Long id = invitaciones
				.findByEmailAndEstadoOrderByCreadoEnDesc(invitado.getEmail(),
						TiendaInvitacion.PENDIENTE)
				.get(0).getId();
		mvc.perform(post("/auth/invitaciones/{id}/rechazar", id)
				.header("Authorization", "Bearer " + jwtInvitado))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.estado").value("rechazada"));
		assertTrue(vinculos.findByTiendaIdAndUsuarioId(tienda.getId(), invitado.getId()).isEmpty());
	}

	private void invitarComoOwner(String email) throws Exception {
		mvc.perform(post("/api/tienda/invitaciones")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug())
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + email + "\"}"))
				.andExpect(status().isOk());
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
