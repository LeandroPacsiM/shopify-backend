package com.tienda.plataforma.catalogo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.tienda.plataforma.catalogo.dto.ImagenResponse;
import com.tienda.plataforma.catalogo.entity.ProductoImagen;

public interface ProductoImagenRepository extends JpaRepository<ProductoImagen, Long> {

	List<ProductoImagen> findByProductoIdOrderByPosicionAscIdAsc(Long productoId);

	/**
	 * Vista del admin (V34–V38): borrador con sus valores publicados, sin el
	 * binario. Excluye tumbas. Portada implícita (V38): la primera viva por
	 * posición (borrador); la publicada, la primera viva PUBLICADO por
	 * `posicion_pub`.
	 */
	@Query("SELECT new com.tienda.plataforma.catalogo.dto.ImagenResponse(i.id, i.url, i.textoAlt, i.posicion, i.variante.id, "
			+ "i.posicion = (SELECT MIN(i2.posicion) FROM ProductoImagen i2 WHERE i2.producto = i.producto AND i2.eliminada = false), "
			+ "i.variantePublicada.id, "
			+ "i.posicionPublicada = (SELECT MIN(i3.posicionPublicada) FROM ProductoImagen i3 WHERE i3.producto = i.producto AND i3.eliminada = false AND i3.estado = 'PUBLICADO'), "
			+ "i.estado)"
			+ " FROM ProductoImagen i WHERE i.producto.id = :productoId AND i.eliminada = false"
			+ " ORDER BY i.posicion ASC, i.id ASC")
	List<ImagenResponse> listarSinBinario(Long productoId);

	/**
	 * Vista del storefront (V36): solo PUBLICADO, con los valores publicados
	 * mapeados a los campos visibles (la vitrina no cambia). Incluye las
	 * tumbas: siguen en tienda hasta que publicar las borra físicamente.
	 * Portada (V38): la primera PUBLICADO por `posicion_pub`.
	 */
	@Query("SELECT new com.tienda.plataforma.catalogo.dto.ImagenResponse(i.id, i.url, i.textoAlt, i.posicion, i.variantePublicada.id, "
			+ "i.posicionPublicada = (SELECT MIN(i2.posicionPublicada) FROM ProductoImagen i2 WHERE i2.producto = i.producto AND i2.estado = 'PUBLICADO'), "
			+ "i.variantePublicada.id, "
			+ "i.posicionPublicada = (SELECT MIN(i3.posicionPublicada) FROM ProductoImagen i3 WHERE i3.producto = i.producto AND i3.estado = 'PUBLICADO'), "
			+ "i.estado)"
			+ " FROM ProductoImagen i WHERE i.producto.id = :productoId AND i.estado = 'PUBLICADO'"
			+ " ORDER BY i.posicionPublicada ASC, i.id ASC")
	List<ImagenResponse> listarPublicadas(Long productoId);

	@Query("SELECT COALESCE(MAX(i.posicion), -1) FROM ProductoImagen i WHERE i.producto.id = :productoId")
	int posicionMaxima(Long productoId);

	@Modifying
	@Query("DELETE FROM ProductoImagen i WHERE i.producto.id = :productoId AND i.eliminada = true")
	void borrarTumbas(Long productoId);
}
