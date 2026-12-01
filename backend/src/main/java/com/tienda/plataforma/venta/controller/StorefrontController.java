package com.tienda.plataforma.venta.controller;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.shared.security.ClientePrincipal;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.venta.dto.ActualizarLineaRequest;
import com.tienda.plataforma.venta.dto.AgregarLineaRequest;
import com.tienda.plataforma.venta.dto.CarritoResponse;
import com.tienda.plataforma.venta.dto.MetodoEnvioResponse;
import com.tienda.plataforma.venta.dto.TrackingResponse;
import com.tienda.plataforma.venta.repository.MetodoEnvioRepository;
import com.tienda.plataforma.venta.service.CarritoService;
import com.tienda.plataforma.venta.service.TrackingService;
import com.tienda.plataforma.venta.service.VisitaService;

import jakarta.validation.Valid;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/** Superficie storefront: datos del propio cliente (RF-STORE-02, RF-SHIP-02). */
@RestController
@RequestMapping("/api/storefront/{slug}")
@Tag(name = "Storefront", description = "Catálogo, carrito y cuenta del cliente por tienda")
public class StorefrontController {

	private final TrackingService trackingService;
	private final CarritoService carritoService;
	private final TiendaRepository tiendas;
	private final MetodoEnvioRepository metodos;
	private final VisitaService visitas;

	public StorefrontController(TrackingService trackingService, CarritoService carritoService,
			TiendaRepository tiendas, MetodoEnvioRepository metodos, VisitaService visitas) {
		this.trackingService = trackingService;
		this.carritoService = carritoService;
		this.tiendas = tiendas;
		this.metodos = metodos;
		this.visitas = visitas;
	}

	@PostMapping("/visita")
	@Operation(summary = "Registra una visita del día (tracking propio, sin PII). 204 siempre.")
	@io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "204",
			description = "Visita contada o tienda inexistente (silencioso)")
	@ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
	public void visita(@PathVariable String slug) {
		tiendas.findBySlug(slug.trim().toLowerCase())
				.ifPresent(t -> visitas.registrar(t.getId()));
	}

	@GetMapping("/envios")
	@Operation(summary = "Métodos de envío activos de la tienda (público, para el checkout)")
	public java.util.List<MetodoEnvioResponse> metodosEnvio(@PathVariable String slug) {
		Long tiendaId = tiendas.findBySlug(slug.trim().toLowerCase())
				.orElseThrow(() -> new NoEncontradoException("tienda")).getId();
		return metodos.findByTiendaIdAndActivoTrue(tiendaId).stream()
				.map(m -> new MetodoEnvioResponse(m.getId(), m.getNombre(), m.getDescripcion(),
						m.getPrecio()))
				.toList();
	}

	@GetMapping("/cuenta/pedidos/{id}/tracking")
	@Operation(summary = "Tracking de un pedido propio, eventos ordenados")
	public TrackingResponse tracking(@PathVariable String slug, @PathVariable Long id) {
		return trackingService.tracking(clienteId(), slug, id);
	}

	@PostMapping("/carrito")
	@Operation(summary = "Recupera o crea el carrito (anónimo o del cliente)")
	public CarritoResponse carrito(@PathVariable String slug,
			@RequestHeader(value = "X-Carrito-Token", required = false) String token) {
		return carritoService.obtenerOCrear(slug, clienteId(), token);
	}

	@PostMapping("/carrito/lineas")
	@Operation(summary = "Agrega una variante al carrito con precio vigente")
	public CarritoResponse agregarLinea(@PathVariable String slug,
			@RequestHeader("X-Carrito-Token") String token,
			@Valid @RequestBody AgregarLineaRequest req) {
		return carritoService.agregarLinea(slug, token, clienteId(), req);
	}

	@PatchMapping("/carrito/lineas/{varianteId}")
	@Operation(summary = "Cambia la cantidad de una línea con precio vigente")
	public CarritoResponse actualizarLinea(@PathVariable String slug,
			@PathVariable Long varianteId,
			@RequestHeader("X-Carrito-Token") String token,
			@Valid @RequestBody ActualizarLineaRequest req) {
		return carritoService.actualizarCantidad(slug, token, clienteId(), varianteId, req);
	}

	@DeleteMapping("/carrito/lineas/{varianteId}")
	@Operation(summary = "Quita una línea del carrito")
	public CarritoResponse quitarLinea(@PathVariable String slug,
			@PathVariable Long varianteId,
			@RequestHeader("X-Carrito-Token") String token) {
		return carritoService.quitarLinea(slug, token, clienteId(), varianteId);
	}

	private Long clienteId() {
		var authentication = SecurityContextHolder.getContext().getAuthentication();
		Object principal = authentication == null ? null : authentication.getPrincipal();
		if (principal instanceof ClientePrincipal p) {
			return p.clienteId();
		}
		if (principal instanceof Long) {
			throw new NoAutorizadoException("se requiere sesión CUSTOMER");
		}
		return null;
	}
}
