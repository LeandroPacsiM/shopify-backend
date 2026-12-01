package com.tienda.plataforma.tenants.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.auth.dto.InvitacionCreadaResponse;
import com.tienda.plataforma.auth.dto.InvitacionResponse;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.TenantContext;
import com.tienda.plataforma.tenants.service.TiendaInvitacionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@RestController
@RequestMapping("/api/tienda/invitaciones")
@Tag(name = "Tienda invitaciones", description = "Invitaciones de staff por correo (Brevo)")
public class AdminInvitacionController {

	private final TiendaInvitacionService invitaciones;

	public AdminInvitacionController(TiendaInvitacionService invitaciones) {
		this.invitaciones = invitaciones;
	}

	@PostMapping
	@Operation(summary = "Invita a un staff por correo (envía enlace por Brevo)")
	public InvitacionCreadaResponse invitar(@Valid @RequestBody InvitarRequest req) {
		Long tiendaId = tiendaId();
		Long actorId = actorId();
		return invitaciones.invitar(tiendaId, actorId, req.email());
	}

	@GetMapping
	@Operation(summary = "Lista invitaciones enviadas por la tienda")
	public List<InvitacionResponse> listar() {
		return invitaciones.listarEnviadas(tiendaId());
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Operation(summary = "Revoca una invitación pendiente")
	public void revocar(@PathVariable Long id) {
		invitaciones.revocar(tiendaId(), id);
	}

	private Long tiendaId() {
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		return TenantContext.actual().getId();
	}

	private Long actorId() {
		Object p = SecurityContextHolder.getContext().getAuthentication() == null ? null
				: SecurityContextHolder.getContext().getAuthentication().getPrincipal();
		if (p instanceof Long l) return l;
		throw new NoAutorizadoException("sin autenticación");
	}

	public record InvitarRequest(@NotBlank @Email String email) {
	}
}
