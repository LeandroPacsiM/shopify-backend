package com.tienda.plataforma.tenants.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Invitación de staff a una tienda (Fase 4). */
@Entity
@Table(name = "tienda_invitaciones")
public class TiendaInvitacion {

	public static final String PENDIENTE = "pendiente";
	public static final String ACEPTADA = "aceptada";
	public static final String RECHAZADA = "rechazada";
	public static final String REVOCADA = "revocada";
	public static final String ROL_STAFF = "staff";

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "tienda_id", nullable = false)
	private Tienda tienda;

	@Column(nullable = false, length = 255)
	private String email;

	@Column(nullable = false, length = 20)
	private String rol = ROL_STAFF;

	@Column(name = "token_hash", nullable = false, unique = true, length = 255)
	private String tokenHash;

	@Column(nullable = false, length = 20)
	private String estado = PENDIENTE;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "creada_por")
	private com.tienda.plataforma.auth.entity.Usuario creadaPor;

	@Column(name = "creado_en", nullable = false)
	private Instant creadoEn = Instant.now();

	@Column(name = "respondido_en")
	private Instant respondidoEn;

	public Long getId() { return id; }
	public Tienda getTienda() { return tienda; }
	public void setTienda(Tienda tienda) { this.tienda = tienda; }
	public String getEmail() { return email; }
	public void setEmail(String email) { this.email = email; }
	public String getRol() { return rol; }
	public void setRol(String rol) { this.rol = rol; }
	public String getTokenHash() { return tokenHash; }
	public void setTokenHash(String tokenHash) { this.tokenHash = tokenHash; }
	public String getEstado() { return estado; }
	public void setEstado(String estado) { this.estado = estado; }
	public com.tienda.plataforma.auth.entity.Usuario getCreadaPor() { return creadaPor; }
	public void setCreadaPor(com.tienda.plataforma.auth.entity.Usuario creadaPor) { this.creadaPor = creadaPor; }
	public Instant getCreadoEn() { return creadoEn; }
	public Instant getRespondidoEn() { return respondidoEn; }
	public void setRespondidoEn(Instant respondidoEn) { this.respondidoEn = respondidoEn; }
}
