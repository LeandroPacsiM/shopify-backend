package com.tienda.plataforma.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

/**
 * RF-AUTH-10 (Fase 3): CUSTOMER con registro normal (nombre/correo/
 * contrasena), cuenta por tienda, JWT + refresh rotado.
 */
@SpringBootTest(properties = "auth.customer.enabled=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ClienteAuthTest {

	@Autowired
	MockMvc mvc;
	@Autowired
	TiendaRepository tiendas;
	@Autowired
	ClienteRepository clientes;

	Tienda tienda;
	String slug;
	String email;

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		slug = "ca-" + tag;
		email = "customer-" + tag + "@example.com";
		tienda = new Tienda();
		tienda.setNombre("CA " + tag);
		tienda.setSlug(slug);
		tienda.setActiva(true);
		tiendas.save(tienda);
	}

	private String cuerpoRegistro() {
		return "{\"tiendaSlug\":\"" + slug + "\",\"nombre\":\"Demo\",\"email\":\"" + email
				+ "\",\"password\":\"secreta01\"}";
	}

	private String cuerpoLogin(String password) {
		return "{\"tiendaSlug\":\"" + slug + "\",\"email\":\"" + email
				+ "\",\"password\":\"" + password + "\"}";
	}

	@Test
	void registroCreaCuentaYEmiteSesion() throws Exception {
		MvcResult registrado = mvc.perform(post("/auth/cliente/registro")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoRegistro()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accessToken").isString())
				.andExpect(cookie().exists("refresh_customer"))
				.andReturn();

		Long clienteId = clientes.findByTiendaIdAndEmail(tienda.getId(), email)
				.orElseThrow().getId();
		assertEquals("Demo",
				clientes.findByTiendaIdAndEmail(tienda.getId(), email).orElseThrow().getNombre());

		// Duplicado en la MISMA tienda: 409.
		mvc.perform(post("/auth/cliente/registro")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoRegistro()))
				.andExpect(status().isConflict());

		// Login con la contrasena: emite otra sesion.
		mvc.perform(post("/auth/cliente/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoLogin("secreta01")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accessToken").isString())
				.andExpect(cookie().exists("refresh_customer"));

		// Contrasena corta: 400.
		mvc.perform(post("/auth/cliente/registro")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoRegistro().replace("secreta01", "corta")))
				.andExpect(status().isBadRequest());
		assertTrue(clienteId > 0);
		assertTrue(registrado.getResponse().getCookie("refresh_customer") != null);
	}

	@Test
	void loginConCredencialesInvalidasEs401Generico() throws Exception {
		mvc.perform(post("/auth/cliente/registro")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoRegistro()))
				.andExpect(status().isOk());

		// Email inexistente y contrasena errada: mismo 401.
		mvc.perform(post("/auth/cliente/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoLogin("otra-clave-1")))
				.andExpect(status().isUnauthorized());
		mvc.perform(post("/auth/cliente/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoLogin("secreta01").replace(email, "nadie@example.com")))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void mismaEmailEnOtraTiendaEsOtraCuenta() throws Exception {
		mvc.perform(post("/auth/cliente/registro")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoRegistro()))
				.andExpect(status().isOk());

		String tag = UUID.randomUUID().toString().substring(0, 8);
		Tienda otra = new Tienda();
		otra.setNombre("CB " + tag);
		otra.setSlug("cb-" + tag);
		otra.setActiva(true);
		tiendas.save(otra);

		// La cuenta de la tienda A no abre en B (404 de recurso: no existe ahi).
		mvc.perform(post("/auth/cliente/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoLogin("secreta01").replace(slug, otra.getSlug())))
				.andExpect(status().isUnauthorized());

		// Mismo email se registra en B con otra contrasena.
		mvc.perform(post("/auth/cliente/registro")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoRegistro().replace(slug, otra.getSlug())
						.replace("secreta01", "otraclave2")))
				.andExpect(status().isOk());
		assertEquals(2, clientes.findAll().stream()
				.filter(c -> c.getEmail().equals(email)).count());
	}

	@Test
	void refreshRotaYReusoRevocaFamilia() throws Exception {
		MvcResult registrado = mvc.perform(post("/auth/cliente/registro")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoRegistro()))
				.andExpect(status().isOk())
				.andReturn();

		String refresh1 = registrado.getResponse().getCookie("refresh_customer").getValue();
		MvcResult rotado = mvc.perform(post("/auth/cliente/refresh")
				.cookie(new jakarta.servlet.http.Cookie("refresh_customer", refresh1)))
				.andExpect(status().isOk())
				.andExpect(cookie().exists("refresh_customer"))
				.andReturn();
		String refresh2 = rotado.getResponse().getCookie("refresh_customer").getValue();
		mvc.perform(post("/auth/cliente/refresh")
				.cookie(new jakarta.servlet.http.Cookie("refresh_customer", refresh2)))
				.andExpect(status().isOk());
		// El reuso del viejo revoca la familia entera.
		mvc.perform(post("/auth/cliente/refresh")
				.cookie(new jakarta.servlet.http.Cookie("refresh_customer", refresh1)))
				.andExpect(status().isUnauthorized());
		mvc.perform(post("/auth/cliente/refresh")
				.cookie(new jakarta.servlet.http.Cookie("refresh_customer", refresh2)))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void logoutRevoca() throws Exception {
		MvcResult registrado = mvc.perform(post("/auth/cliente/registro")
				.contentType(MediaType.APPLICATION_JSON)
				.content(cuerpoRegistro()))
				.andExpect(status().isOk())
				.andReturn();
		String refresh = registrado.getResponse().getCookie("refresh_customer").getValue();
		mvc.perform(post("/auth/cliente/logout")
				.cookie(new jakarta.servlet.http.Cookie("refresh_customer", refresh)))
				.andExpect(status().isNoContent());
		mvc.perform(post("/auth/cliente/refresh")
				.cookie(new jakarta.servlet.http.Cookie("refresh_customer", refresh)))
				.andExpect(status().isUnauthorized());
	}
}
