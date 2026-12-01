package com.tienda.plataforma.catalogo.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.RestController;

import com.tienda.plataforma.catalogo.dto.CrearProductoRequest;
import com.tienda.plataforma.catalogo.dto.CrearVarianteRequest;
import com.tienda.plataforma.catalogo.dto.EditarVarianteRequest;
import com.tienda.plataforma.catalogo.dto.ImagenResponse;
import com.tienda.plataforma.catalogo.dto.ProductoAdminResponse;
import com.tienda.plataforma.catalogo.dto.ProductoResponse;
import com.tienda.plataforma.catalogo.dto.VarianteResponse;
import com.tienda.plataforma.catalogo.entity.Producto;
import com.tienda.plataforma.catalogo.service.ProductoService;
import com.tienda.plataforma.shared.exception.NoAutorizadoException;
import com.tienda.plataforma.shared.security.TenantContext;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Admin de tienda: catálogo (RF-ADMIN-01). Tienda por TenantFilter. */
@RestController
@RequestMapping("/api/tienda/productos")
@Tag(name = "Tienda catálogo", description = "Productos y variantes de la tienda")
public class AdminCatalogoController {

	private final ProductoService productoService;

	public AdminCatalogoController(ProductoService productoService) {
		this.productoService = productoService;
	}

	@GetMapping
	@Operation(summary = "Lista productos de la tienda por estado (default: activos)")
	public List<ProductoResponse> listar(
			@RequestParam(defaultValue = Producto.ACTIVO) String estado) {
		return productoService.listar(tiendaId(), estado);
	}

	@PostMapping
	@Operation(summary = "Crea un producto en borrador")
	public ProductoResponse crear(@Valid @RequestBody CrearProductoRequest req) {
		return productoService.crear(tiendaId(), req);
	}

	public record EditarProductoRequest(String titulo, String descripcion) {
	}

	@GetMapping("/{id}")
	@Operation(summary = "Detalle del producto con descripción")
	public ProductoAdminResponse detalle(@PathVariable Long id) {
		return productoService.detalle(tiendaId(), id);
	}

	@PatchMapping("/{id}")
	@Operation(summary = "Edita título y descripción (el slug no cambia)")
	public ProductoResponse editar(@PathVariable Long id,
			@Valid @RequestBody EditarProductoRequest req) {
		return productoService.editar(tiendaId(), id, req.titulo(), req.descripcion());
	}

	@GetMapping("/{id}/imagenes")
	@Operation(summary = "Lista imágenes del producto ordenadas")
	public List<ImagenResponse> imagenes(@PathVariable Long id) {
		return productoService.imagenes(tiendaId(), id);
	}

	@PostMapping("/{id}/imagenes/archivo")
	@Operation(summary = "Sube un archivo de imagen (JPEG, PNG o WebP, máximo 2 MB)")
	public ImagenResponse subirImagen(@PathVariable Long id,
			@RequestParam("archivo") MultipartFile archivo,
			@RequestParam(value = "textoAlt", required = false) String textoAlt,
			@RequestParam(value = "varianteId", required = false) Long varianteId) throws java.io.IOException {
		return productoService.subirImagen(tiendaId(), id,
				archivo == null ? null : archivo.getBytes(), textoAlt, varianteId);
	}

	public record AsignarImagenRequest(Long varianteId) {
	}

	@PatchMapping("/{id}/imagenes/{imgId}")
	@Operation(summary = "Asigna la imagen a una variante (varianteId null = todas)")
	public ImagenResponse asignarImagen(@PathVariable Long id, @PathVariable Long imgId,
			@RequestBody(required = false) AsignarImagenRequest req) {
		return productoService.asignarImagen(tiendaId(), id, imgId,
				req == null ? null : req.varianteId());
	}

	public record OrdenarImagenesRequest(java.util.List<Long> orden) {
	}

	@PatchMapping("/{id}/imagenes/orden")
	@Operation(summary = "Reordena la galería completa: la primera imagen es la portada (V38)")
	public List<ImagenResponse> reordenarImagenes(@PathVariable Long id,
			@RequestBody OrdenarImagenesRequest req) {
		return productoService.reordenarImagenes(tiendaId(), id,
				req == null ? null : req.orden());
	}

	@PatchMapping("/{id}/imagenes/publicar")
	@Operation(summary = "Publica la galería: lo subido y los cambios salen a la tienda")
	public List<ImagenResponse> publicarImagenes(@PathVariable Long id) {
		return productoService.publicarImagenes(tiendaId(), id);
	}

	@PatchMapping("/{id}/publicar-cambios")
	@Operation(summary = "Publica todo lo pendiente de la página: datos, variantes y galería")
	public void publicarTodo(@PathVariable Long id) {
		productoService.publicarTodo(tiendaId(), id);
	}

	@DeleteMapping("/{id}/imagenes/{imgId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Operation(summary = "Quita una imagen del producto (no borra el producto)")
	public void quitarImagen(@PathVariable Long id, @PathVariable Long imgId) {
		productoService.quitarImagen(tiendaId(), id, imgId);
	}

	@PatchMapping("/{id}/publicar")
	@Operation(summary = "Publica un producto")
	public ProductoResponse publicar(@PathVariable Long id) {
		return productoService.publicar(tiendaId(), id);
	}

	@PatchMapping("/{id}/archivar")
	@Operation(summary = "Archiva un producto (no lo borra)")
	public ProductoResponse archivar(@PathVariable Long id) {
		return productoService.archivar(tiendaId(), id);
	}

	@PatchMapping("/{id}/despublicar")
	@Operation(summary = "Despublica un producto activo (pasa a borrador)")
	public ProductoResponse despublicar(@PathVariable Long id) {
		return productoService.despublicar(tiendaId(), id);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
	@Operation(summary = "Elimina un producto sin pedidos asociados (con historial: archivar)")
	public void eliminar(@PathVariable Long id) {
		productoService.eliminar(tiendaId(), id);
	}

	@GetMapping("/{id}/variantes")
	@Operation(summary = "Lista variantes del producto")
	public List<VarianteResponse> variantes(@PathVariable Long id) {
		return productoService.variantes(tiendaId(), id);
	}

	@PostMapping("/{id}/variantes")
	@Operation(summary = "Crea una variante comprable")
	public VarianteResponse crearVariante(@PathVariable Long id, @Valid @RequestBody CrearVarianteRequest req) {
		return productoService.crearVariante(tiendaId(), id, req);
	}

	@PatchMapping("/{id}/variantes/{varianteId}")
	@Operation(summary = "Edita SKU, precio, costo o estado de una variante (Nivel 2)")
	public VarianteResponse editarVariante(@PathVariable Long id, @PathVariable Long varianteId,
			@Valid @RequestBody EditarVarianteRequest req) {
		return productoService.editarVariante(tiendaId(), id, varianteId, req);
	}

	private Long tiendaId() {
		if (TenantContext.actual() == null) {
			throw new NoAutorizadoException("sin tienda");
		}
		return TenantContext.actual().getId();
	}
}
