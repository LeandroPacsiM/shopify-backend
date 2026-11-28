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
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Imagen de la plantilla subida por el dueño (V39). Tabla
 * `tienda_imagenes`: una fila por (tienda, clave); la URL se guarda
 * en `tema_config` al guardar el tema y se sirve públicamente. */
@Entity
@Table(name = "tienda_imagenes",
		uniqueConstraints = @UniqueConstraint(name = "uq_tienda_imagen",
				columnNames = { "tienda_id", "clave" }))
@Getter
@Setter
@NoArgsConstructor
public class TiendaImagen {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "tienda_id", nullable = false)
	private Tienda tienda;

	/** Espacio del editor: hero_secundario, salud_tall, galeria_1… */
	@Column(nullable = false, length = 50)
	private String clave;

	@Column(nullable = false, length = 500)
	private String url;

	@Column(nullable = false)
	private byte[] datos;

	@Column(nullable = false, length = 50)
	private String mime;

	@Column(nullable = false)
	private Instant creadoEn = Instant.now();

	@Column(nullable = false)
	private Instant actualizadoEn = Instant.now();
}
