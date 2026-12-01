package com.tienda.plataforma.tenants.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.TenantContext;
import com.tienda.plataforma.tenants.dto.ClienteAdminResponse;
import com.tienda.plataforma.tenants.service.ClienteAdminService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Clientes de la tienda para owner/staff (solo lectura, sin hashes). */
@RestController
@RequestMapping("/api/tienda/clientes")
@Tag(name = "Tienda clientes", description = "CUSTOMERS de la tienda")
public class AdminClienteController {

	private final ClienteAdminService clientes;

	public AdminClienteController(ClienteAdminService clientes) {
		this.clientes = clientes;
	}

	@GetMapping
	@Operation(summary = "Lista los clientes de la tienda (recientes primero)")
	public List<ClienteAdminResponse> listar() {
		return clientes.listar(tiendaId());
	}

	@GetMapping("/{id}")
	@Operation(summary = "Ficha de un cliente de la tienda")
	public ClienteAdminResponse detalle(@PathVariable Long id) {
		return clientes.detalle(tiendaId(), id);
	}

	private Long tiendaId() {
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		return TenantContext.actual().getId();
	}
}
