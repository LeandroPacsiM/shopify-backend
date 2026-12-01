package com.tienda.plataforma.tenants.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.tenants.dto.TiendaPublicaResponse;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Catálogo público de tiendas publicadas (landing). Sin auth. */
@RestController
@RequestMapping("/api/tiendas")
@Tag(name = "Tiendas públicas", description = "Listado de storefronts publicados")
public class PublicTiendaCatalogoController {

	private final TiendaRepository tiendas;

	public PublicTiendaCatalogoController(TiendaRepository tiendas) {
		this.tiendas = tiendas;
	}

	@GetMapping
	@Operation(summary = "Lista las tiendas activas (catálogo público)")
	public List<TiendaPublicaResponse> listar() {
		return tiendas.findAll().stream()
				.filter(t -> Boolean.TRUE.equals(t.getActiva()))
				.filter(t -> t.getSlug() == null || !t.getSlug().matches("^[a-z]{1,2}-[0-9a-f]{8}$"))
				.map(t -> new TiendaPublicaResponse(t.getSlug(), t.getNombre(),
						t.getDescripcion(), t.getLogoUrl(), t.getBannerUrl(),
						t.getColorPrincipal(), t.getTemplateId()))
				.toList();
	}
}
