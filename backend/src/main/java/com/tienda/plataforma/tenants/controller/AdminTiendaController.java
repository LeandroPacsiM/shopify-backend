package com.tienda.plataforma.tenants.controller;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.http.HttpStatus;

import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.TenantContext;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.service.TiendaConfigService;
import com.tienda.plataforma.tenants.service.TiendaPropiedadService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Tienda propia: ver/editar datos + transferencia de propiedad (ADR-016).
 * GET lo lee cualquier miembro; PATCH y transferencia exigen STORE_OWNER
 * (matcher `ownerDeTienda`).
 */
@RestController
@RequestMapping("/api/tienda/tienda")
@Tag(name = "Tienda tienda", description = "Datos y propiedad de la tienda")
public class AdminTiendaController {

	public record TransferirRequest(@NotNull Long nuevoOwnerId) {
	}

	public record ActualizarTiendaRequest(
			@Size(max = 255) String nombre,
			@Size(max = 255) String descripcion,
			@Size(max = 500) String logoUrl,
			@Size(max = 500) String bannerUrl,
			@Pattern(regexp = "#[0-9a-fA-F]{6}") String colorPrincipal) {
	}

	public record ActualizarTemaRequest(
			@Pattern(regexp = "[a-z0-9-]+") String templateId,
			String config) {
	}

	public record TiendaResponse(Long id, String nombre, String slug,
			String descripcion, Boolean activa, String logoUrl,
			String bannerUrl, String colorPrincipal, String templateId,
			String temaConfig) {
		static TiendaResponse de(Tienda t) {
			return new TiendaResponse(t.getId(), t.getNombre(), t.getSlug(),
					t.getDescripcion(), t.getActiva(), t.getLogoUrl(),
					t.getBannerUrl(), t.getColorPrincipal(), t.getTemplateId(),
					t.getTemaConfig());
		}
	}

	private final TiendaPropiedadService propiedad;
	private final TiendaConfigService config;

	public AdminTiendaController(TiendaPropiedadService propiedad, TiendaConfigService config) {
		this.propiedad = propiedad;
		this.config = config;
	}

	@GetMapping
	@Operation(summary = "Lee los datos de la tienda activa")
	public TiendaResponse leer() {
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		return TiendaResponse.de(config.leer(TenantContext.actual().getId()));
	}

	@PatchMapping
	@Operation(summary = "Edita nombre, descripción y estilo (solo owner; slug inmutable)")
	public TiendaResponse actualizar(@Valid @RequestBody ActualizarTiendaRequest req) {
		exigirStaff();
		return TiendaResponse.de(config.actualizar(TenantContext.actual().getId(),
				req.nombre(), req.descripcion(), req.logoUrl(), req.bannerUrl(),
				req.colorPrincipal()));
	}

	@GetMapping("/tema")
	@Operation(summary = "Lee el tema del editor (cualquier miembro)")
	public TiendaResponse leerTema() {
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		return TiendaResponse.de(config.leer(TenantContext.actual().getId()));
	}

	@PatchMapping("/tema")
	@Operation(summary = "Guarda el tema del editor (solo owner)")
	public TiendaResponse guardarTema(@Valid @RequestBody ActualizarTemaRequest req) {
		exigirStaff();
		return TiendaResponse.de(config.actualizarTema(TenantContext.actual().getId(),
				req.templateId(), req.config()));
	}

	public record ImagenTemaResponse(String clave, String url) {
	}

	@PostMapping("/imagenes/{clave}")
	@Operation(summary = "Sube (o reemplaza) la imagen de un espacio del editor (solo owner; solo archivos)")
	public ImagenTemaResponse subirImagenTema(
			@PathVariable String clave,
			@RequestParam("archivo") org.springframework.web.multipart.MultipartFile archivo)
			throws java.io.IOException {
		exigirStaff();
		String url = config.subirImagenTema(TenantContext.actual().getId(), clave,
				archivo == null ? null : archivo.getBytes());
		return new ImagenTemaResponse(clave, url);
	}

	@DeleteMapping("/imagenes/{clave}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Operation(summary = "Quita la imagen del espacio (vuelve la de la plantilla)")
	public void quitarImagenTema(@PathVariable String clave) {
		exigirStaff();
		config.quitarImagenTema(TenantContext.actual().getId(), clave);
	}

	private void exigirStaff() {
		Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
		if (!(principal instanceof Long)) {
			throw new NoAutorizadoException("sin autenticación");
		}
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
	}

	@PatchMapping("/propietario")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Operation(summary = "Transfiere la propiedad a otro miembro activo (atómica)")
	public void transferir(@Valid @RequestBody TransferirRequest req) {
		Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
		if (!(principal instanceof Long actorId)) {
			throw new NoAutorizadoException("sin autenticación");
		}
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		propiedad.transferir(TenantContext.actual().getId(), actorId, req.nuevoOwnerId());
	}
}
