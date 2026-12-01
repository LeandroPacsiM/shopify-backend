package com.tienda.plataforma.catalogo.dto;

/** Detalle admin: borrador con sus valores publicados (V37) para el badge Pendiente. */
public record ProductoAdminResponse(Long id, String titulo, String slug, String estado,
		String descripcion, String tituloPublicado, String descripcionPublicada) {

	public static ProductoAdminResponse de(com.tienda.plataforma.catalogo.entity.Producto p) {
		return new ProductoAdminResponse(p.getId(), p.getTitulo(), p.getSlug(), p.getEstado(),
				p.getDescripcion(), p.getTituloPublicado(), p.getDescripcionPublicada());
	}
}
