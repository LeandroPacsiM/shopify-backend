package com.tienda.plataforma.venta.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import com.tienda.plataforma.venta.entity.VisitaDiaria;

public interface VisitaDiariaRepository extends JpaRepository<VisitaDiaria, Long> {

	Optional<VisitaDiaria> findByTiendaIdAndFecha(Long tiendaId, LocalDate fecha);

	List<VisitaDiaria> findByTiendaIdAndFechaBetween(Long tiendaId, LocalDate desde, LocalDate hasta);

	/**
	 * Suma atómica del día; si dos visitas llegan a la vez, la segunda
	 * actualiza la fila creada por la primera (carrera resuelta en BD).
	 * La fecha la pone la aplicación (UTC, igual que los rangos de
	 * MetricasService): CURRENT_DATE dependería de la zona de la BD y
	 * partiría el día 19:00–24:00 en dev local (Lima).
	 */
	@Modifying
	@Query(value = "INSERT INTO visitas_diarias (tienda_id, fecha, visitas, creado_en) VALUES (:tiendaId, :fecha, 1, NOW()) ON CONFLICT (tienda_id, fecha) DO UPDATE SET visitas = visitas_diarias.visitas + 1", nativeQuery = true)
	int registrarVisita(Long tiendaId, LocalDate fecha);
}
