package com.tienda.plataforma.venta.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;

import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.TenantContext;
import com.tienda.plataforma.venta.dto.CrearMetodoEnvioRequest;
import com.tienda.plataforma.venta.dto.MetodoEnvioResponse;
import com.tienda.plataforma.venta.service.MetodoEnvioService;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Admin de tienda: alta de métodos de envío (solo owner; el checkout solo usa activos). */
@RestController
@RequestMapping("/api/tienda/envios")
@Tag(name = "Tienda envíos", description = "Métodos de envío de la tienda")
public class AdminMetodoEnvioController {

	private final MetodoEnvioService envios;

	public AdminMetodoEnvioController(MetodoEnvioService envios) {
		this.envios = envios;
	}

	@PostMapping("/metodos")
	@ResponseStatus(HttpStatus.CREATED)
	public MetodoEnvioResponse crear(@Valid @RequestBody CrearMetodoEnvioRequest req) {
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		return envios.crear(TenantContext.actual().getId(), req);
	}
}
