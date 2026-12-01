package com.tienda.plataforma.platform.planes.entity;

import java.math.BigDecimal;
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
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "planes")
@Getter
@Setter
@NoArgsConstructor
public class Plan {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 30)
	private String codigo;

	@Column(nullable = false, length = 60)
	private String nombre;

	@Column(name = "precio_mensual", nullable = false, precision = 12, scale = 2)
	private BigDecimal precioMensual = BigDecimal.ZERO;

	@Column(name = "precio_anual", nullable = false, precision = 12, scale = 2)
	private BigDecimal precioAnual = BigDecimal.ZERO;

	@Column(name = "limite_productos")
	private Integer limiteProductos;

	@Column(name = "limite_staff")
	private Integer limiteStaff;

	@Column(name = "almacenamiento_gb")
	private Integer almacenamientoGb;

	@Column(columnDefinition = "TEXT")
	private String features;

	@Column(nullable = false)
	private Boolean activo = Boolean.TRUE;

	@Column(nullable = false)
	private Integer orden = 0;

	@CreationTimestamp
	private Instant creadoEn;

	@UpdateTimestamp
	private Instant actualizadoEn;
}