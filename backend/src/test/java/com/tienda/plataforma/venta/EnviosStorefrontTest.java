package com.tienda.plataforma.venta;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.tienda.plataforma.auth.entity.Usuario;
import com.tienda.plataforma.auth.repository.UsuarioRepository;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaUsuario;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.tenants.repository.TiendaUsuarioRepository;
import com.tienda.plataforma.venta.entity.MetodoEnvio;
import com.tienda.plataforma.venta.repository.MetodoEnvioRepository;

/** Métodos de envío públicos por tienda (para el checkout aislado). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EnviosStorefrontTest {

	@Autowired
	MockMvc mvc;
	@Autowired
	PlatformTransactionManager txManager;
	@Autowired
	TiendaRepository tiendas;
	@Autowired
	TiendaUsuarioRepository vinculos;
	@Autowired
	UsuarioRepository usuarios;
	@Autowired
	MetodoEnvioRepository metodos;

	Tienda tienda;

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		new TransactionTemplate(txManager).executeWithoutResult(s -> {
			tienda = nuevaTienda("E-" + tag, "e-" + tag, "eo-" + tag);
			nuevoMetodo(tienda, "Estándar " + tag, "10.00", true);
			nuevoMetodo(tienda, "Viejo " + tag, "5.00", false);

			Tienda otra = nuevaTienda("EO-" + tag, "eo-" + tag, "eoo-" + tag);
			nuevoMetodo(otra, "Ajeno " + tag, "7.00", true);
		});
	}

	private Tienda nuevaTienda(String nombre, String slug, String tagDueno) {
		Tienda t = new Tienda();
		t.setNombre(nombre);
		t.setSlug(slug);
		t.setActiva(true);
		tiendas.save(t);
		Usuario dueno = new Usuario();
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

	@Test
	void listaSoloActivosDeLaTiendaSinJwt() throws Exception {
		mvc.perform(get("/api/storefront/{slug}/envios", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].nombre").value(org.hamcrest.Matchers.startsWith("Estándar")))
				.andExpect(jsonPath("$[0].precio").value(10.00));
	}

	@Test
	void slugDesconocidoSeDeniga() throws Exception {
		// TenantFilter niega con 403 los slugs inexistentes (no revela si existe).
		mvc.perform(get("/api/storefront/{slug}/envios", "no-existe-" + tienda.getSlug()))
				.andExpect(status().isForbidden());
	}

	private void nuevoMetodo(Tienda tienda, String nombre, String precio, boolean activo) {
		MetodoEnvio m = new MetodoEnvio();
		m.setTienda(tienda);
		m.setNombre(nombre);
		m.setPrecio(new BigDecimal(precio));
		m.setActivo(activo);
		metodos.save(m);
	}
}
