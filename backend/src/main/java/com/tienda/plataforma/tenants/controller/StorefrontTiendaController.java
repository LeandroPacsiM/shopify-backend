package com.tienda.plataforma.tenants.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.service.TiendaConfigService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Vitrina pública: datos visibles de la tienda (nombre, estilo, tema). Sin JWT. */
@RestController
@RequestMapping("/api/storefront/{slug}")
@Tag(name = "Storefront tienda", description = "Datos públicos de la tienda")
public class StorefrontTiendaController {

	public record TiendaPublicaResponse(String nombre, String slug, String descripcion,
			String logoUrl, String bannerUrl, String colorPrincipal, String templateId,
			Map<String, Object> tema) {
		static TiendaPublicaResponse de(Tienda t, Map<String, Object> tema) {
			return new TiendaPublicaResponse(t.getNombre(), t.getSlug(), t.getDescripcion(),
					t.getLogoUrl(), t.getBannerUrl(), t.getColorPrincipal(), t.getTemplateId(),
					tema);
		}
	}

	private final TiendaConfigService config;

	public StorefrontTiendaController(TiendaConfigService config) {
		this.config = config;
	}

	@GetMapping("/tienda")
	@Operation(summary = "Datos públicos de la tienda para pintar la vitrina")
	public TiendaPublicaResponse tienda(@PathVariable String slug) {
		Tienda tienda = config.leerPorSlug(slug);
		return TiendaPublicaResponse.de(tienda, config.temaPublico(tienda));
	}
}
