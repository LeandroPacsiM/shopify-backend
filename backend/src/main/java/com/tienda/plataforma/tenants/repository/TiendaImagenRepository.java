package com.tienda.plataforma.tenants.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tienda.plataforma.tenants.entity.TiendaImagen;

public interface TiendaImagenRepository extends JpaRepository<TiendaImagen, Long> {

	Optional<TiendaImagen> findByTiendaIdAndClave(Long tiendaId, String clave);

	void deleteByTiendaIdAndClave(Long tiendaId, String clave);
}
