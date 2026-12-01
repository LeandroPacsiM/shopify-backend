package com.tienda.plataforma.tenants.dto;

/** Tienda publicada (catálogo público del landing). Sin datos del owner. */
public record TiendaPublicaResponse(String slug, String nombre, String descripcion,
		String logoUrl, String bannerUrl, String colorPrincipal, String plantilla) {
}
