package com.tienda.plataforma.tenants.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tienda.plataforma.tenants.entity.Cliente;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {

	Optional<Cliente> findByTiendaIdAndEmail(Long tiendaId, String email);

	List<Cliente> findByTiendaId(Long tiendaId);

	List<Cliente> findByTiendaIdOrderByCreadoEnDesc(Long tiendaId);
}
