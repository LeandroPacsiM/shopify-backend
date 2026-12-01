package com.tienda.plataforma.chat.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tienda.plataforma.chat.entity.ChatMensaje;

public interface ChatMensajeRepository extends JpaRepository<ChatMensaje, Long> {
	List<ChatMensaje> findByConversacionIdOrderByCreadoEnAsc(Long conversacionId);
}
