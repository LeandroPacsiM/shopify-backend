package com.tienda.plataforma.inventario.service;

import java.util.Optional;

import org.springframework.stereotype.Service;

import com.tienda.plataforma.inventario.entity.ArticuloInventario;
import com.tienda.plataforma.inventario.entity.NivelInventario;
import com.tienda.plataforma.inventario.repository.ArticuloInventarioRepository;
import com.tienda.plataforma.inventario.repository.NivelInventarioRepository;

/**
 * Consulta de stock vendible por variante (RF-CART-01): la misma fuente que
 * usa la reserva del checkout (disponible - reservado, todas las sedes).
 * Alineado con Shopify: una variante sin ficha de inventario NUNCA abastecida
 * está agotada (nace con cantidad 0); solo el opt-out explícito
 * (controlaStock=false) vende sin tope.
 */
@Service
public class StockVendibleService {

	private final ArticuloInventarioRepository articulos;
	private final NivelInventarioRepository niveles;

	public StockVendibleService(ArticuloInventarioRepository articulos, NivelInventarioRepository niveles) {
		this.articulos = articulos;
		this.niveles = niveles;
	}

	/** Vendible total de la variante en todas las ubicaciones; 0 si no tiene
	 * ficha (agotada) e Integer.MAX_VALUE si no controla stock (opt-out). */
	public int vendibleDeVariante(Long varianteId) {
		Optional<ArticuloInventario> articulo = articulos.findByVarianteId(varianteId);
		if (articulo.isEmpty()) {
			return 0;
		}
		if (!Boolean.TRUE.equals(articulo.get().getControlaStock())) {
			return Integer.MAX_VALUE;
		}
		return niveles.findByArticuloId(articulo.get().getId()).stream()
				.mapToInt(NivelInventario::vendible)
				.sum();
	}

	/** Para DTOs públicos: null cuando la variante no controla stock. */
	public Integer vendiblePublico(Long varianteId) {
		int vendible = vendibleDeVariante(varianteId);
		return vendible == Integer.MAX_VALUE ? null : Math.max(vendible, 0);
	}
}
