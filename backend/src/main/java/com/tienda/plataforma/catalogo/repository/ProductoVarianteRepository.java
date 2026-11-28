package com.tienda.plataforma.catalogo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.tienda.plataforma.catalogo.entity.ProductoVariante;

import jakarta.persistence.LockModeType;

public interface ProductoVarianteRepository extends JpaRepository<ProductoVariante, Long> {

	Optional<ProductoVariante> findBySku(String sku);

	List<ProductoVariante> findByProductoId(Long productoId);

	/** SKUs existentes de la tienda con el prefijo dado (SKU automático). */
	@Query("SELECT v.sku FROM ProductoVariante v WHERE v.producto.tienda.id = :tiendaId"
			+ " AND v.sku IS NOT NULL AND UPPER(v.sku) LIKE CONCAT(UPPER(:prefijo), '-%')")
	List<String> skusConPrefijo(@Param("tiendaId") Long tiendaId, @Param("prefijo") String prefijo);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	Optional<ProductoVariante> findConBloqueoById(Long id);
}
