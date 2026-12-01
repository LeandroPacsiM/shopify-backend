package com.tienda.plataforma.chat.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "chat_conversaciones")
public class ChatConversacion {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "tienda_id", nullable = false)
	private Long tiendaId;

	@Column(name = "cliente_id", nullable = false)
	private Long clienteId;

	@Column(name = "creado_en", nullable = false)
	private Instant creadoEn = Instant.now();

	@Column(name = "actualizado_en", nullable = false)
	private Instant actualizadoEn = Instant.now();

	public Long getId() { return id; }
	public Long getTiendaId() { return tiendaId; }
	public void setTiendaId(Long tiendaId) { this.tiendaId = tiendaId; }
	public Long getClienteId() { return clienteId; }
	public void setClienteId(Long clienteId) { this.clienteId = clienteId; }
	public Instant getCreadoEn() { return creadoEn; }
	public Instant getActualizadoEn() { return actualizadoEn; }
	public void setActualizadoEn(Instant actualizadoEn) { this.actualizadoEn = actualizadoEn; }
}
