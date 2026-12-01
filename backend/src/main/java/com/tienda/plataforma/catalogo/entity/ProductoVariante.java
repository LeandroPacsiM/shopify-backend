package com.tienda.plataforma.catalogo.entity;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Versión comprable de un producto. Tabla `producto_variantes`. */
@Entity
@Table(name = "producto_variantes")
@Getter
@Setter
@NoArgsConstructor
public class ProductoVariante {

	/**
	 * Backfill de seguridad (V37): quien construya directo con estado
	 * PUBLICADO hereda el borrador como publicado; crearVariante usa
	 * BORRADOR y no copia nada hasta Publicar.
	 */
	@PrePersist
	void publicarInicial() {
		if ("PUBLICADO".equals(estado)) {
			if (skuPublicado == null) {
				skuPublicado = sku;
			}
			if (precioPublicado == null) {
				precioPublicado = precio;
			}
			if (costoPublicado == null) {
				costoPublicado = costo;
			}
			if (activoPublicado == null) {
				activoPublicado = activo;
			}
		}
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "producto_id", nullable = false)
	private Producto producto;

	/** Único cuando no es nulo. */
	@Column(unique = true, length = 100)
	private String sku;

	@Column(length = 100)
	private String codigoBarras;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal precio;

	@Column(precision = 12, scale = 2)
	private BigDecimal precioComparativo;

	/** Costo de la variante para margen (V32, Nivel 2). NULL = por definir. */
	@Column(precision = 12, scale = 2)
	private BigDecimal costo;

	private Integer pesoGramos;

	@Column(nullable = false)
	private Boolean activo = true;

	/** BORRADOR = nueva, invisible en tienda hasta Publicar (V37). */
	@Column(nullable = false, length = 20)
	private String estado = "PUBLICADO";

	/** Copias vigentes en tienda (V37); sin Publicar la tienda no las ve. */
	@Column(name = "sku_pub", length = 100)
	private String skuPublicado;

	@Column(name = "precio_pub", precision = 12, scale = 2)
	private BigDecimal precioPublicado;

	@Column(name = "costo_pub", precision = 12, scale = 2)
	private BigDecimal costoPublicado;

	@Column(name = "activo_pub")
	private Boolean activoPublicado;

@CreationTimestamp
	private Instant creadoEn;

	public boolean comprable() {
		return "PUBLICADO".equals(estado) && Boolean.TRUE.equals(activoPublicado)
				&& precioPublicado != null && producto != null && producto.comprable();
	}

	/** Valores vigentes con fallback al borrador (mensajes y usos no críticos). */
	public String skuVigente() {
		return skuPublicado != null ? skuPublicado : sku;
	}

	public BigDecimal precioVigente() {
		return precioPublicado != null ? precioPublicado : precio;
	}

	public BigDecimal costoVigente() {
		return costoPublicado != null ? costoPublicado : costo;
	}
}

