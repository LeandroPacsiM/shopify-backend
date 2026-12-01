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
@Table(name = "platform_chat_mensajes")
@Getter
@Setter
@NoArgsConstructor
public class PlatformChatMensaje {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "conversacion_id", nullable = false)
	private Long conversacionId;

	@Column(name = "autor_tipo", nullable = false, length = 20)
	private String autorTipo;

	@Column(name = "autor_id", nullable = false)
	private Long autorId;

	@Column(columnDefinition = "TEXT")
	private String texto;

	@Column(name = "imagen_datos")
	private byte[] imagenDatos;

	@Column(name = "imagen_mime", length = 50)
	private String imagenMime;

	@Column(name = "creado_en", nullable = false)
	private Instant creadoEn = Instant.now();

	@Column(name = "leido_en")
	private Instant leidoEn;
}