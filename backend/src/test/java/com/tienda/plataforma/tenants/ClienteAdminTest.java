package com.tienda.plataforma.tenants;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.shared.security.JwtService;
import com.tienda.plataforma.tenants.entity.Cliente;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;

/** El owner/staff ve los CUSTOMERS de su tienda, nunca hashes ni ajenos. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ClienteAdminTest {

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
	ClienteRepository clientes;

	Tienda tienda;
	String jwtOwner;

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("C-" + tag);
		tienda.setSlug("c-" + tag);
		tienda.setActiva(true);
		tiendas.save(tienda);
		jwtOwner = jwtVinculado("cao-" + tag, TiendaUsuario.STORE_OWNER);
		nuevoCliente("ana-" + tag);
		nuevoCliente("beto-" + tag);
	}

	@Test
	void listaSinHash() throws Exception {
		mvc.perform(get("/api/tienda/clientes")
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].passwordHash").doesNotExist())
				.andExpect(jsonPath("$[0].pedidos").value(0));
	}

	@Test
	void detalleYAjenaNoExiste() throws Exception {
		Long id = clientes.findByTiendaId(tienda.getId()).get(0).getId();
		mvc.perform(get("/api/tienda/clientes/{id}", id)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.email").exists())
				.andExpect(jsonPath("$.passwordHash").doesNotExist());

		mvc.perform(get("/api/tienda/clientes/{id}", 999999L)
				.header("Authorization", "Bearer " + jwtOwner)
				.header("X-Tienda-Slug", tienda.getSlug()))
				.andExpect(status().isNotFound());
	}

	private void nuevoCliente(String tag) {
		Cliente c = new Cliente();
		c.setTienda(tienda);
		c.setEmail(tag + "@example.com");
		c.setNombre(tag);
		c.setAceptaMarketing(false);
		clientes.save(c);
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
