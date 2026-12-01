package com.tienda.plataforma.chat.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "chat_mensajes")
public class ChatMensaje {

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

	public Long getId() { return id; }
	public Long getConversacionId() { return conversacionId; }
	public void setConversacionId(Long conversacionId) { this.conversacionId = conversacionId; }
	public String getAutorTipo() { return autorTipo; }
	public void setAutorTipo(String autorTipo) { this.autorTipo = autorTipo; }
	public Long getAutorId() { return autorId; }
	public void setAutorId(Long autorId) { this.autorId = autorId; }
	public String getTexto() { return texto; }
	public void setTexto(String texto) { this.texto = texto; }
	public byte[] getImagenDatos() { return imagenDatos; }
	public void setImagenDatos(byte[] imagenDatos) { this.imagenDatos = imagenDatos; }
	public String getImagenMime() { return imagenMime; }
	public void setImagenMime(String imagenMime) { this.imagenMime = imagenMime; }
	public Instant getCreadoEn() { return creadoEn; }
	public Instant getLeidoEn() { return leidoEn; }
	public void setLeidoEn(Instant leidoEn) { this.leidoEn = leidoEn; }
}
