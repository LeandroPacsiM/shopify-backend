package com.tienda.plataforma.chat.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tienda.plataforma.chat.entity.ChatConversacion;

public interface ChatConversacionRepository extends JpaRepository<ChatConversacion, Long> {
	Optional<ChatConversacion> findByTiendaIdAndClienteId(Long tiendaId, Long clienteId);
	List<ChatConversacion> findByTiendaIdOrderByActualizadoEnDesc(Long tiendaId);
}
