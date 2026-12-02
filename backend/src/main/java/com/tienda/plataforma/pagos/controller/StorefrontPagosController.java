package com.tienda.plataforma.pagos.controller;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.pagos.dto.ConfigPagoResponse;
import com.tienda.plataforma.pagos.repository.TiendaPasarelaRepository;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Storefront público: qué pasarela usa la tienda (la pública es publicable). */
@RestController
@RequestMapping("/api/storefront/{slug}/pagos")
@Tag(name = "Storefront pagos", description = "Configuración pública de cobro")
public class StorefrontPagosController {

	private final TiendaRepository tiendas;
	private final TiendaPasarelaRepository credenciales;

	public StorefrontPagosController(TiendaRepository tiendas, TiendaPasarelaRepository credenciales) {
		this.tiendas = tiendas;
		this.credenciales = credenciales;
	}

	@GetMapping("/config")
	@Transactional(readOnly = true)
	@Operation(summary = "Proveedor activo y clave pública (test)")
	public ConfigPagoResponse config(@PathVariable String slug) {
		var tienda = tiendas.findBySlug(slug).orElseThrow(() -> new NoEncontradoException("tienda"));
		return credenciales.findByTiendaIdAndPasarela_CodigoAndActivoTrue(tienda.getId(), "stripe")
				.filter(c -> "test".equals(c.getModo()))
				.map(c -> new ConfigPagoResponse("stripe", c.getClavePublica()))
				.orElseGet(() -> new ConfigPagoResponse("mock", null));
	}
}
