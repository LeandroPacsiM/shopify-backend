package com.tienda.plataforma.catalogo.dto;

public record ProductoResponse(Long id, String titulo, String slug, String estado,
		/** Vendible total del producto (suma de variantes); null = sin variantes
		 * o todas sin tope (el listado pinta "—"). Cero = agotado. */
		Integer inventario) {

	public static ProductoResponse de(com.tienda.plataforma.catalogo.entity.Producto p) {
		return new ProductoResponse(p.getId(), p.getTitulo(), p.getSlug(), p.getEstado(), null);
	}
}
