package com.tienda.plataforma.platform.planes.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.tienda.plataforma.platform.planes.entity.Plan;

public interface PlanRepository extends JpaRepository<Plan, Long> {
	List<Plan> findAllByOrderByOrdenAscIdAsc();
}