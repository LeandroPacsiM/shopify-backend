package com.tienda.plataforma.catalogo.dto;

import java.math.BigDecimal;

public record VarianteResponse(Long id, String sku, BigDecimal precio, boolean activo,
		Integer vendible, BigDecimal costo, String estado, String skuPublicado, BigDecimal precioPublicado,
		BigDecimal costoPublicado, Boolean activoPublicado) {

	/** Vista admin: borrador con sus valores publicados (V37) para el badge Pendiente. */
	public static VarianteResponse de(com.tienda.plataforma.catalogo.entity.ProductoVariante v) {
		return new VarianteResponse(v.getId(), v.getSku(), v.getPrecio(),
				Boolean.TRUE.equals(v.getActivo()), null, v.getCosto(), v.getEstado(),
				v.getSkuPublicado(), v.getPrecioPublicado(), v.getCostoPublicado(),
				v.getActivoPublicado());
	}

	/**
	 * Vista pública con stock vendible (V37): publica los valores vigentes
	 * en los mismos campos (la vitrina no cambia). Sin costo: dato interno.
	 */
	public static VarianteResponse dePublicada(com.tienda.plataforma.catalogo.entity.ProductoVariante v,
			Integer vendible) {
		return new VarianteResponse(v.getId(), v.getSkuPublicado(), v.getPrecioPublicado(),
				Boolean.TRUE.equals(v.getActivoPublicado()), vendible, null, v.getEstado(),
				v.getSkuPublicado(), v.getPrecioPublicado(), v.getCostoPublicado(),
				v.getActivoPublicado());
	}
}
