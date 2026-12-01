package com.tienda.plataforma.platform.chat.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tienda.plataforma.platform.chat.entity.PlatformChatMensaje;

public interface PlatformChatMensajeRepository extends JpaRepository<PlatformChatMensaje, Long> {
	List<PlatformChatMensaje> findByConversacionIdOrderByCreadoEnAsc(Long conversacionId);
}