package com.tienda.plataforma.auth.controller;

import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.auth.dto.InvitacionResponse;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.tenants.service.TiendaInvitacionService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Buzón del usuario: invitaciones a ser staff, de cualquier tienda. Sin tenant. */
@RestController
@RequestMapping("/auth/invitaciones")
@Tag(name = "Mis invitaciones", description = "Buzón de invitaciones a staff (Fase 4)")
public class MisInvitacionesController {

	private final TiendaInvitacionService invitaciones;

	public MisInvitacionesController(TiendaInvitacionService invitaciones) {
		this.invitaciones = invitaciones;
	}

	@GetMapping("/recibidas")
	@Operation(summary = "Lista mis invitaciones pendientes")
	public List<InvitacionResponse> recibidas() {
		return invitaciones.recibidas(usuarioId());
	}

	@PostMapping("/{id}/aceptar")
	@Operation(summary = "Acepta ser staff de la tienda")
	public InvitacionResponse aceptar(@PathVariable Long id) {
		return invitaciones.aceptar(id, usuarioId());
	}

	@PostMapping("/{id}/rechazar")
	@Operation(summary = "Rechaza la invitación")
	public InvitacionResponse rechazar(@PathVariable Long id) {
		return invitaciones.rechazar(id, usuarioId());
	}

	private Long usuarioId() {
		var auth = SecurityContextHolder.getContext().getAuthentication();
		Object principal = auth == null ? null : auth.getPrincipal();
		if (!(principal instanceof Long id)) {
			throw new NoAutorizadoException("sin autenticación");
		}
		return id;
	}
}
