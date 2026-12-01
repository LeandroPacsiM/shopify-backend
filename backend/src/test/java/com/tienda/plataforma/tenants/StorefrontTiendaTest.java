package com.tienda.plataforma.tenants;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

/** Vitrina pública: ficha de la tienda sin JWT (pinta Gummi). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class StorefrontTiendaTest {

	@Autowired
	MockMvc mvc;
	@Autowired
	TiendaRepository tiendas;

	Tienda tienda;

	@BeforeEach
	void fixtures() {
		String tag = UUID.randomUUID().toString().substring(0, 8);
		tienda = new Tienda();
		tienda.setNombre("Pub " + tag);
		tienda.setSlug("pub-" + tag);
		tienda.setDescripcion("Vitrina");
		tienda.setColorPrincipal("#112233");
		tienda.setActiva(true);
		tiendas.save(tienda);
	}

	@Test
	void fichaPublicaSinAuth() throws Exception {
		mvc.perform(get("/api/storefront/{slug}/tienda", tienda.getSlug()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.nombre").value(tienda.getNombre()))
				.andExpect(jsonPath("$.colorPrincipal").value("#112233"))
				.andExpect(jsonPath("$.templateId").value("gummi"))
				.andExpect(jsonPath("$.tema").isMap());
	}

	@Test
	void slugInexistenteEs403() throws Exception {
		mvc.perform(get("/api/storefront/no-existe-xyz/tienda"))
				.andExpect(status().isForbidden());
	}
}
