package com.tienda.plataforma.venta.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.TenantContext;
import com.tienda.plataforma.venta.dto.MetricasResumenResponse;
import com.tienda.plataforma.venta.service.MetricasService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Dueño de tienda: informes y estadísticas (RF-MET-01, Fase 1 Nivel 1). */
@RestController
@RequestMapping("/api/tienda/metricas")
@Tag(name = "Tienda métricas", description = "Resumen Nivel 1 con datos reales")
public class MetricasController {

	private final MetricasService metricas;

	public MetricasController(MetricasService metricas) {
		this.metricas = metricas;
	}

	@GetMapping("/resumen")
	@Operation(summary = "Resumen: ventas, pedidos, clientes, top y stock bajo")
	public MetricasResumenResponse resumen() {
		return metricas.resumen(tiendaId());
	}

	private Long tiendaId() {
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		return TenantContext.actual().getId();
	}
}
