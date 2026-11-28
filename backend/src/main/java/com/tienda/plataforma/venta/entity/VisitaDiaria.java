package com.tienda.plataforma.venta.entity;

import java.time.Instant;
import java.time.LocalDate;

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

import com.tienda.plataforma.tenants.entity.Tienda;

/**
 * Conteo diario de visitas del storefront (V33, Fase 3). Tracking propio:
 * sin cookies ni PII; una fila por tienda y día.
 */
@Entity
@Table(name = "visitas_diarias",
		uniqueConstraints = @UniqueConstraint(name = "uq_visita_tienda_fecha",
				columnNames = { "tienda_id", "fecha" }))
@Getter
@Setter
@NoArgsConstructor
public class VisitaDiaria {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "tienda_id", nullable = false)
	private Tienda tienda;

	@Column(nullable = false)
	private LocalDate fecha;

	@Column(nullable = false)
	private Integer visitas = 0;

	private Instant creadoEn;
}
