package com.tienda.plataforma.venta.service;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.venta.repository.VisitaDiariaRepository;

/**
 * Tracking propio del storefront (Fase 3): cuenta una visita por carga de
 * página. Sin cookies ni PII; el upsert atómico resuelve carreras.
 */
@Service
public class VisitaService {

	private final VisitaDiariaRepository visitas;

	public VisitaService(VisitaDiariaRepository visitas) {
		this.visitas = visitas;
	}

	@Transactional
	public void registrar(Long tiendaId) {
		visitas.registrarVisita(tiendaId, LocalDate.now(ZoneOffset.UTC));
	}

	@Transactional(readOnly = true)
	public long totalEntre(Long tiendaId, LocalDate desde, LocalDate hasta) {
		return visitas.findByTiendaIdAndFechaBetween(tiendaId, desde, hasta).stream()
				.mapToLong(v -> v.getVisitas() == null ? 0 : v.getVisitas())
				.sum();
	}

	/** Mapa fecha → visitas del rango (días sin fila = 0), para la curva. */
	@Transactional(readOnly = true)
	public Map<LocalDate, Long> porDia(Long tiendaId, LocalDate desde, LocalDate hasta) {
		Map<LocalDate, Long> curva = new TreeMap<>();
		for (LocalDate dia = desde; !dia.isAfter(hasta); dia = dia.plusDays(1)) {
			curva.put(dia, 0L);
		}
		visitas.findByTiendaIdAndFechaBetween(tiendaId, desde, hasta)
				.forEach(v -> curva.put(v.getFecha(), v.getVisitas() == null ? 0L : v.getVisitas()));
		return curva;
	}
}
