package com.tienda.plataforma.platform.chat.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tienda.plataforma.platform.chat.entity.PlatformChatConversacion;

public interface PlatformChatConversacionRepository extends JpaRepository<PlatformChatConversacion, Long> {
	Optional<PlatformChatConversacion> findByTiendaIdAndStoreownerUsuarioId(Long tiendaId, Long storeownerUsuarioId);
	List<PlatformChatConversacion> findAllByOrderByActualizadoEnDesc();
	List<PlatformChatConversacion> findByTiendaId(Long tiendaId);
}