package com.tienda.plataforma.platform.chat.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "platform_chat_conversaciones")
@Getter
@Setter
@NoArgsConstructor
public class PlatformChatConversacion {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "tienda_id", nullable = false)
	private Long tiendaId;

	@Column(name = "storeowner_usuario_id", nullable = false)
	private Long storeownerUsuarioId;

	@Column(name = "creado_en", nullable = false)
	private Instant creadoEn = Instant.now();

	@Column(name = "actualizado_en", nullable = false)
	private Instant actualizadoEn = Instant.now();
}