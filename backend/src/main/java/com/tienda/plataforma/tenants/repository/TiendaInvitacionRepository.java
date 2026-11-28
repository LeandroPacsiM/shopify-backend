package com.tienda.plataforma.tenants.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tienda.plataforma.tenants.entity.TiendaInvitacion;

public interface TiendaInvitacionRepository extends JpaRepository<TiendaInvitacion, Long> {
	Optional<TiendaInvitacion> findByTokenHash(String tokenHash);
	List<TiendaInvitacion> findByTiendaIdOrderByCreadoEnDesc(Long tiendaId);
	Optional<TiendaInvitacion> findByTiendaIdAndEmailAndEstado(Long tiendaId, String email, String estado);
	List<TiendaInvitacion> findByEmailAndEstadoOrderByCreadoEnDesc(String email, String estado);
}
