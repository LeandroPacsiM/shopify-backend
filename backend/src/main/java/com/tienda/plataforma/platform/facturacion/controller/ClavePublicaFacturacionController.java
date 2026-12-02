package com.tienda.plataforma.platform.facturacion.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Clave publicable del cobro de SUSCRIPCIONES (pago del plan). Sin auth:
 * es la misma clase de llave que la pk de Stripe Elements en el checkout. */
@RestController
@Tag(name = "Config pública", description = "Claves publicables para el front")
public class ClavePublicaFacturacionController {

	private final String clavePublica;

	public ClavePublicaFacturacionController(
			@Value("${stripe.publishable-key:}") String clavePublica) {
		this.clavePublica = clavePublica == null ? "" : clavePublica.trim();
	}

	@GetMapping("/api/config/facturacion")
	@Operation(summary = "Clave pública de Stripe para pagar el plan (vacía si no hay)")
	public java.util.Map<String, String> clave() {
		return java.util.Map.of("clavePublica", clavePublica);
	}
}
