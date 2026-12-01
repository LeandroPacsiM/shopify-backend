package com.tienda.plataforma.platform.ops.controller;

import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.platform.ops.service.OpsPlataformaService;
import com.tienda.plataforma.platform.planes.entity.Plan;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

@RestController
@RequestMapping("/api/ops")
@Tag(name = "Ops plataforma", description = "Panel del dueño de la plataforma")
public class OpsPlataformaController {

	private final OpsPlataformaService svc;

	public OpsPlataformaController(OpsPlataformaService svc) {
		this.svc = svc;
	}

	@GetMapping("/dashboard")
	@Operation(summary = "KPIs agregados del ecosistema")
	public OpsPlataformaService.DashboardKpis dashboard() {
		admin();
		return svc.dashboard();
	}

	@GetMapping("/storeowners")
	@Operation(summary = "Lista de storeowners con su plan (sin datos internos)")
	public List<OpsPlataformaService.StoreownerRow> storeowners(
			@RequestParam(required = false) String plan,
			@RequestParam(required = false) String estado,
			@RequestParam(required = false) String q) {
		admin();
		return svc.listarStoreowners(plan, estado, q);
	}

	@GetMapping("/storeowners/{tiendaId}/ficha")
	@Operation(summary = "Ficha de cuenta/suscripción de un storeowner (sin datos internos)")
	public OpsPlataformaService.FichaStoreowner ficha(@PathVariable Long tiendaId) {
		admin();
		return svc.ficha(tiendaId);
	}

	@GetMapping("/planes")
	@Operation(summary = "Catálogo de planes")
	public List<Plan> planes() {
		admin();
		return svc.listarPlanes();
	}

	@PatchMapping("/planes/{id}")
	@Operation(summary = "Actualiza un plan del catálogo")
	public Plan actualizarPlan(@PathVariable Long id, @RequestBody OpsPlataformaService.PlanUpdate upd) {
		admin();
		return svc.actualizarPlan(id, upd);
	}

	private void admin() {
		var auth = SecurityContextHolder.getContext().getAuthentication();
		Object p = auth == null ? null : auth.getPrincipal();
		boolean es = auth != null && p instanceof Long
				&& auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_admin"));
		if (!es) throw new NoAutorizadoException("sin admin");
	}
}