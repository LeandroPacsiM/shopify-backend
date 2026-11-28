package com.tienda.plataforma.catalogo.service;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.catalogo.dto.CrearProductoRequest;
import com.tienda.plataforma.catalogo.dto.CrearVarianteRequest;
import com.tienda.plataforma.catalogo.dto.ImagenResponse;
import com.tienda.plataforma.catalogo.dto.ProductoAdminResponse;
import com.tienda.plataforma.catalogo.dto.ProductoResponse;
import com.tienda.plataforma.catalogo.dto.VarianteResponse;
import com.tienda.plataforma.catalogo.entity.Producto;
import com.tienda.plataforma.catalogo.entity.ProductoImagen;
import com.tienda.plataforma.catalogo.repository.ProductoImagenRepository;
import com.tienda.plataforma.shared.exception.SolicitudInvalidaException;
import com.tienda.plataforma.catalogo.entity.ProductoVariante;
import com.tienda.plataforma.catalogo.repository.ProductoRepository;
import com.tienda.plataforma.catalogo.repository.ProductoVarianteRepository;
import com.tienda.plataforma.shared.auditoria.AuditoriaService;
import com.tienda.plataforma.shared.exception.ConflictoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

/** RF-ADMIN-01: catálogo de la tienda (Flujo 2 de 05, sin combinaciones ambiguas por ahora). */
@Service
public class ProductoService {

	private final ProductoRepository productos;
	private final ProductoVarianteRepository variantes;
	private final ProductoImagenRepository imagenes;
	private final TiendaRepository tiendas;
	private final AuditoriaService auditoria;
	private final com.tienda.plataforma.venta.repository.PedidoItemRepository pedidoItems;
	private final com.tienda.plataforma.inventario.service.StockVendibleService stock;

	public ProductoService(ProductoRepository productos, ProductoVarianteRepository variantes,
			ProductoImagenRepository imagenes, TiendaRepository tiendas,
			AuditoriaService auditoria,
			com.tienda.plataforma.venta.repository.PedidoItemRepository pedidoItems,
			com.tienda.plataforma.inventario.service.StockVendibleService stock) {
		this.productos = productos;
		this.variantes = variantes;
		this.imagenes = imagenes;
		this.tiendas = tiendas;
		this.auditoria = auditoria;
		this.pedidoItems = pedidoItems;
		this.stock = stock;
	}

	@Transactional(readOnly = true)
	public List<ProductoResponse> listar(Long tiendaId, String estado) {
		String filtro = switch (estado == null ? "" : estado.trim().toLowerCase()) {
			case "", Producto.ACTIVO -> Producto.ACTIVO;
			case Producto.BORRADOR -> Producto.BORRADOR;
			case Producto.ARCHIVADO -> Producto.ARCHIVADO;
			default -> throw new SolicitudInvalidaException(
					"estado inválido (activo, borrador o archivado)");
		};
		return productos.findByTiendaIdAndEstado(tiendaId, filtro).stream()
				.map(p -> new ProductoResponse(p.getId(), p.getTitulo(), p.getSlug(), p.getEstado(),
						inventarioDe(p)))
				.toList();
	}

	/** Vendible total del producto para el listado: suma de variantes con
	 * tope; null si no tiene variantes o todas son "sin seguimiento". */
	private Integer inventarioDe(Producto producto) {
		List<ProductoVariante> vs = variantes.findByProductoId(producto.getId());
		if (vs.isEmpty()) {
			return null;
		}
		int total = 0;
		boolean algunaConTope = false;
		for (ProductoVariante v : vs) {
			Integer vendible = stock.vendiblePublico(v.getId());
			if (vendible != null) {
				algunaConTope = true;
				total += vendible;
			}
		}
		return algunaConTope ? total : null;
	}

	@Transactional
	public ProductoResponse crear(Long tiendaId, CrearProductoRequest req) {
		Tienda tienda = tiendas.findById(tiendaId).orElseThrow(() -> new NoEncontradoException("tienda"));
		if (productos.findBySlug(req.slug()).isPresent()) {
			throw new ConflictoException("slug en uso");
		}
		Producto producto = new Producto();
		producto.setTienda(tienda);
		producto.setTitulo(req.titulo());
		producto.setTituloPublicado(req.titulo());
		producto.setSlug(req.slug());
		producto.setDescripcion(req.descripcion());
		producto.setDescripcionPublicada(req.descripcion());
		producto.setEstado(Producto.BORRADOR);
		producto.setCreadoEn(Instant.now());
		producto.setActualizadoEn(Instant.now());
		productos.save(producto);
		auditoria.registrar("productos", producto.getId(), "producto.crear");
		return ProductoResponse.de(producto);
	}

	@Transactional
	public ProductoResponse publicar(Long tiendaId, Long productoId) {
		Producto producto = deLaTienda(tiendaId, productoId);
		producto.setEstado(Producto.ACTIVO);
		producto.setPublicadoEn(Instant.now());
		producto.setActualizadoEn(Instant.now());
		productos.save(producto);
		// Publicar arrastra todo lo pendiente (V37): crear → publicar → vender sigue igual.
		publicarTodo(tiendaId, productoId);
		auditoria.registrar("productos", producto.getId(), "producto.publicar");
		return ProductoResponse.de(producto);
	}

	/**
	 * Publica todos los cambios pendientes de la página (V37): datos
	 * generales, variantes (las BORRADOR salen a la venta) y galería.
	 */
	@Transactional
	public void publicarTodo(Long tiendaId, Long productoId) {
		Producto producto = deLaTienda(tiendaId, productoId);
		producto.setTituloPublicado(producto.getTitulo());
		producto.setDescripcionPublicada(producto.getDescripcion());
		productos.save(producto);
		for (ProductoVariante variante : variantes.findByProductoId(productoId)) {
			variante.setEstado("PUBLICADO");
			variante.setSkuPublicado(variante.getSku());
			variante.setPrecioPublicado(variante.getPrecio());
			variante.setCostoPublicado(variante.getCosto());
			variante.setActivoPublicado(variante.getActivo());
			variantes.save(variante);
		}
		publicarImagenes(tiendaId, productoId);
		auditoria.registrar("productos", productoId, "producto.publicar_todo");
	}

	@Transactional
	public ProductoResponse archivar(Long tiendaId, Long productoId) {
		Producto producto = deLaTienda(tiendaId, productoId);
		producto.setEstado(Producto.ARCHIVADO);
		producto.setActualizadoEn(Instant.now());
		productos.save(producto);
		auditoria.registrar("productos", producto.getId(), "producto.archivar");
		return ProductoResponse.de(producto);
	}

	/** Despublica (V38b): activo → borrador. Sale de la tienda (el storefront
	 * solo lista ACTIVO); lo publicado queda intacto para cuando se vuelva
	 * a publicar. Es el "Borrador" del dropdown de estado estilo Shopify. */
	@Transactional
	public ProductoResponse despublicar(Long tiendaId, Long productoId) {
		Producto producto = deLaTienda(tiendaId, productoId);
		if (!Producto.ACTIVO.equals(producto.getEstado())) {
			throw new ConflictoException("solo un producto activo puede pasar a borrador");
		}
		producto.setEstado(Producto.BORRADOR);
		producto.setActualizadoEn(Instant.now());
		productos.save(producto);
		auditoria.registrar("productos", producto.getId(), "producto.despublicar");
		return ProductoResponse.de(producto);
	}

	/**
	 * Elimina un producto (más acciones, estilo Shopify). La BD hace cascada
	 * de variantes, inventario, galería y demás; `pedido_items` es SET NULL,
	 * pero la regla anti-DELETE con historial manda: si alguna variante tiene
	 * pedidos, se rechaza con 409 y se sugiere archivar.
	 */
	@Transactional
	public void eliminar(Long tiendaId, Long productoId) {
		Producto producto = deLaTienda(tiendaId, productoId);
		boolean conPedidos = variantes.findByProductoId(productoId).stream()
				.anyMatch(v -> !pedidoItems.findByVarianteId(v.getId()).isEmpty());
		if (conPedidos) {
			throw new ConflictoException(
					"el producto tiene pedidos asociados: no se puede eliminar, archívalo");
		}
		productos.delete(producto);
		auditoria.registrar("productos", productoId, "producto.eliminar");
	}

	@Transactional(readOnly = true)
	public ProductoAdminResponse detalle(Long tiendaId, Long productoId) {
		return ProductoAdminResponse.de(deLaTienda(tiendaId, productoId));
	}

	@Transactional
	public ProductoResponse editar(Long tiendaId, Long productoId, String titulo,
			String descripcion) {
		Producto producto = deLaTienda(tiendaId, productoId);
		boolean cambia = false;
		if (titulo != null) {
			String limpio = titulo.trim();
			if (limpio.isEmpty() || limpio.length() > 255) {
				throw new SolicitudInvalidaException("título inválido");
			}
			if (!limpio.equals(producto.getTitulo())) {
				producto.setTitulo(limpio);
				cambia = true;
			}
		}
		if (descripcion != null) {
			String limpio = descripcion.trim();
			if (limpio.length() > 2000) {
				throw new SolicitudInvalidaException("descripción muy larga");
			}
			String valor = limpio.isEmpty() ? null : limpio;
			if (valor == null ? producto.getDescripcion() != null
					: !valor.equals(producto.getDescripcion())) {
				producto.setDescripcion(valor);
				cambia = true;
			}
		}
		if (titulo == null && descripcion == null) {
			throw new SolicitudInvalidaException("nada que actualizar");
		}
		if (cambia) {
			producto.setActualizadoEn(Instant.now());
			productos.save(producto);
			auditoria.registrar("productos", producto.getId(), "producto.editar");
		}
		return ProductoResponse.de(producto);
	}

	/** Tope de subida de imagen de producto (V34, decisión 2026-11-26). */
	public static final int TAMANO_MAX_IMAGEN = 2 * 1024 * 1024;

	@Transactional(readOnly = true)
	public List<ImagenResponse> imagenes(Long tiendaId, Long productoId) {
		deLaTienda(tiendaId, productoId);
		return imagenes.listarSinBinario(productoId);
	}

	/** Fila única recalculada (portada implícita V38) desde el listado. */
	private ImagenResponse respuestaDe(Long productoId, Long imagenId) {
		return imagenes.listarSinBinario(productoId).stream()
				.filter(i -> i.id().equals(imagenId))
				.findFirst()
				.orElseThrow(() -> new NoEncontradoException("imagen"));
	}

	@Transactional
	public ImagenResponse subirImagen(Long tiendaId, Long productoId, byte[] datos,
			String textoAlt, Long varianteId) {
		Producto producto = deLaTienda(tiendaId, productoId);
		if (datos == null || datos.length == 0) {
			throw new SolicitudInvalidaException("archivo vacío");
		}
		if (datos.length > TAMANO_MAX_IMAGEN) {
			throw new SolicitudInvalidaException("imagen muy pesada (máximo 2 MB)");
		}
		String mime = mimePorContenido(datos);
		if (mime == null) {
			throw new SolicitudInvalidaException("tipo de imagen no permitido (solo JPEG, PNG o WebP)");
		}
		String alt = textoAlt == null ? null : textoAlt.trim();
		if (alt != null) {
			alt = alt.isEmpty() ? null : alt.substring(0, Math.min(alt.length(), 255));
		}
		int posicion = imagenes.posicionMaxima(productoId) + 1;
		ProductoImagen imagen = new ProductoImagen();
		imagen.setProducto(producto);
		imagen.setUrl("por-asignar");
		imagen.setDatos(datos);
		imagen.setMime(mime);
		imagen.setTextoAlt(alt);
		imagen.setPosicion(posicion);
		imagen.setVariante(varianteDeProducto(producto, varianteId));
		imagen.setEstado("BORRADOR");
		ProductoImagen guardada = imagenes.save(imagen);
		guardada.setUrl("/api/storefront/" + producto.getTienda().getSlug()
				+ "/imagenes/" + guardada.getId());
		auditoria.registrar("producto_imagenes", guardada.getId(), "producto.agregar_imagen");
		return respuestaDe(productoId, guardada.getId());
	}

	/**
	 * Asigna una imagen existente a una variante del mismo producto
	 * (V34b). `varianteId` null = foto general (todas las variantes).
	 */
	@Transactional
	public ImagenResponse asignarImagen(Long tiendaId, Long productoId, Long imagenId,
			Long varianteId) {
		Producto producto = deLaTienda(tiendaId, productoId);
		ProductoImagen imagen = imagenes.findById(imagenId)
				.orElseThrow(() -> new NoEncontradoException("imagen"));
		if (!imagen.getProducto().getId().equals(producto.getId())) {
			throw new NoEncontradoException("imagen");
		}
		imagen.setVariante(varianteDeProducto(producto, varianteId));
		imagenes.save(imagen);
		auditoria.registrar("producto_imagenes", imagenId, "producto.asignar_imagen");
		return respuestaDe(productoId, imagenId);
	}

	/**
	 * Reordena la galería (V38, estilo Shopify): la portada es la primera
	 * por posición, así que cambiar la portada = reordenar. Exige la lista
	 * COMPLETA de imágenes vivas en el nuevo orden (nada queda sin posición).
	 */
	@Transactional
	public List<ImagenResponse> reordenarImagenes(Long tiendaId, Long productoId, List<Long> orden) {
		deLaTienda(tiendaId, productoId);
		if (orden == null || orden.isEmpty()) {
			throw new SolicitudInvalidaException("orden vacío");
		}
		if (orden.size() != new java.util.HashSet<>(orden).size()) {
			throw new SolicitudInvalidaException("el orden tiene ids repetidos");
		}
		List<ProductoImagen> vivas = imagenes.findByProductoIdOrderByPosicionAscIdAsc(productoId)
				.stream().filter(i -> !Boolean.TRUE.equals(i.getEliminada())).toList();
		if (orden.size() != vivas.size()
				|| !vivas.stream().map(ProductoImagen::getId).allMatch(orden::contains)) {
			throw new SolicitudInvalidaException("el orden debe incluir todas las imágenes vivas del producto");
		}
		for (int i = 0; i < orden.size(); i++) {
			ProductoImagen imagen = imagenes.findById(orden.get(i))
					.orElseThrow(() -> new NoEncontradoException("imagen"));
			imagen.setPosicion(i);
			imagenes.save(imagen);
		}
		auditoria.registrar("productos", productoId, "producto.reordenar_imagenes");
		return imagenes(tiendaId, productoId);
	}

	/** Variante del mismo producto o null; la de otro producto se rechaza. */
	private ProductoVariante varianteDeProducto(Producto producto, Long varianteId) {
		if (varianteId == null) {
			return null;
		}
		ProductoVariante variante = variantes.findById(varianteId)
				.orElseThrow(() -> new NoEncontradoException("variante"));
		if (!variante.getProducto().getId().equals(producto.getId())) {
			throw new SolicitudInvalidaException("la variante no es del producto");
		}
		return variante;
	}

	/** Binario + MIME para servido público (solo si el producto es de la tienda). */
	@Transactional(readOnly = true)
	public BinarioImagen binario(Long tiendaId, Long imagenId) {
		ProductoImagen imagen = imagenes.findById(imagenId)
				.orElseThrow(() -> new NoEncontradoException("imagen"));
		if (!imagen.getProducto().getTienda().getId().equals(tiendaId)) {
			throw new NoEncontradoException("imagen");
		}
		if (imagen.getDatos() == null || imagen.getMime() == null) {
			throw new NoEncontradoException("imagen");
		}
		return new BinarioImagen(imagen.getDatos(), imagen.getMime());
	}

	public record BinarioImagen(byte[] datos, String mime) {
	}

	/** MIME por bytes mágicos (no confía en la extensión ni el header). */
	public static String mimePorContenido(byte[] datos) {
		if (datos.length >= 3 && (datos[0] & 0xFF) == 0xFF
				&& (datos[1] & 0xFF) == 0xD8 && (datos[2] & 0xFF) == 0xFF) {
			return "image/jpeg";
		}
		if (datos.length >= 8 && (datos[0] & 0xFF) == 0x89 && datos[1] == 0x50
				&& datos[2] == 0x4E && datos[3] == 0x47 && datos[4] == 0x0D
				&& datos[5] == 0x0A && datos[6] == 0x1A && datos[7] == 0x0A) {
			return "image/png";
		}
		if (datos.length >= 12 && datos[0] == 0x52 && datos[1] == 0x49
				&& datos[2] == 0x46 && datos[3] == 0x46 && datos[8] == 0x57
				&& datos[9] == 0x45 && datos[10] == 0x42 && datos[11] == 0x50) {
			return "image/webp";
		}
		return null;
	}

	@Transactional
	public void quitarImagen(Long tiendaId, Long productoId, Long imagenId) {
		Producto producto = deLaTienda(tiendaId, productoId);
		ProductoImagen imagen = imagenes.findById(imagenId)
				.orElseThrow(() -> new NoEncontradoException("imagen"));
		if (!imagen.getProducto().getId().equals(producto.getId())) {
			throw new NoEncontradoException("imagen");
		}
		if ("BORRADOR".equals(imagen.getEstado())) {
			imagenes.delete(imagen);
		} else {
			// Tumba (V36): sale del admin pero sigue en tienda hasta publicar.
			imagen.setEliminada(true);
			imagenes.save(imagen);
		}
		auditoria.registrar("producto_imagenes", imagenId, "producto.quitar_imagen");
	}

	/**
	 * Publica la galería (V36): borra tumbas, copia borrador a publicado
	 * (variante, portada) y pasa BORRADOR a PUBLICADO. Lo no tocado queda igual.
	 */
	@Transactional
	public List<ImagenResponse> publicarImagenes(Long tiendaId, Long productoId) {
		deLaTienda(tiendaId, productoId);
		imagenes.borrarTumbas(productoId);
		for (ProductoImagen imagen : imagenes.findByProductoIdOrderByPosicionAscIdAsc(productoId)) {
			imagen.setEstado("PUBLICADO");
			imagen.setVariantePublicada(imagen.getVariante());
			imagen.setPosicionPublicada(imagen.getPosicion());
			imagenes.save(imagen);
		}
		auditoria.registrar("productos", productoId, "producto.publicar_imagenes");
		return imagenes(tiendaId, productoId);
	}

	@Transactional(readOnly = true)
	public List<VarianteResponse> variantes(Long tiendaId, Long productoId) {
		deLaTienda(tiendaId, productoId);
		return variantes.findByProductoId(productoId).stream().map(VarianteResponse::de).toList();
	}

	/** SKU automático (2026-11-27): prefijo = primera palabra del título del
	 * producto (máx 6 letras) + consecutivo libre en la tienda (ZAP-1, ZAP-2…).
	 * Solo cuando el dueño no escribió uno. */
	private String skuAutomatico(Long tiendaId, Producto producto) {
		String titulo = producto.getTitulo() == null ? "" : producto.getTitulo().trim();
		String prefijo = titulo.split("\\s+")[0].replaceAll("[^A-Za-z0-9]", "");
		if (prefijo.isBlank()) {
			prefijo = "SKU";
		}
		prefijo = prefijo.substring(0, Math.min(prefijo.length(), 3)).toUpperCase();
		Set<Integer> usados = new HashSet<>();
		for (String sku : variantes.skusConPrefijo(tiendaId, prefijo)) {
			try {
				usados.add(Integer.parseInt(sku.substring(prefijo.length() + 1)));
			} catch (NumberFormatException | IndexOutOfBoundsException ignored) {
				// sku con formato distinto (ej. código del proveedor): no molesta.
			}
		}
		int n = 1;
		while (usados.contains(n)) {
			n++;
		}
		return prefijo + "-" + n;
	}

	@Transactional
	public VarianteResponse crearVariante(Long tiendaId, Long productoId, CrearVarianteRequest req) {
		Producto producto = deLaTienda(tiendaId, productoId);
		String sku = req.sku() == null || req.sku().isBlank()
				? skuAutomatico(tiendaId, producto)
				: req.sku().trim();
		if (variantes.findBySku(sku).isPresent()) {
			throw new ConflictoException("sku en uso");
		}
		ProductoVariante variante = new ProductoVariante();
		variante.setProducto(producto);
		variante.setSku(sku);
		variante.setPrecio(req.precio());
		variante.setPrecioComparativo(req.precioComparativo());
		variante.setCosto(req.costo());
		variante.setPesoGramos(req.pesoGramos());
		variante.setActivo(true);
		variante.setEstado("BORRADOR");
		variante.setCreadoEn(Instant.now());
		variantes.save(variante);
		auditoria.registrar("producto_variantes", variante.getId(), "producto.crear_variante");
		return VarianteResponse.de(variante);
	}

	/** Edición parcial: titularidad tienda + producto, SKU único, sin negativos. */
	@Transactional
	public VarianteResponse editarVariante(Long tiendaId, Long productoId, Long varianteId,
			com.tienda.plataforma.catalogo.dto.EditarVarianteRequest req) {
		Producto producto = deLaTienda(tiendaId, productoId);
		ProductoVariante variante = variantes.findById(varianteId)
				.orElseThrow(() -> new NoEncontradoException("variante"));
		if (!variante.getProducto().getId().equals(producto.getId())) {
			throw new NoEncontradoException("variante");
		}
		if (req.sku() != null) {
			String sku = req.sku().trim();
			variantes.findBySku(sku).ifPresent(otra -> {
				if (!otra.getId().equals(variante.getId())) {
					throw new ConflictoException("sku en uso");
				}
			});
			variante.setSku(sku.isEmpty() ? null : sku);
		}
		if (req.precio() != null) {
			variante.setPrecio(req.precio());
		}
		if (req.precioComparativo() != null) {
			variante.setPrecioComparativo(req.precioComparativo());
		}
		if (req.costo() != null) {
			variante.setCosto(req.costo());
		}
		if (req.activo() != null) {
			variante.setActivo(req.activo());
		}
		variantes.save(variante);
		auditoria.registrar("producto_variantes", variante.getId(), "producto.editar_variante");
		return VarianteResponse.de(variante);
	}

	private Producto deLaTienda(Long tiendaId, Long productoId) {
		Producto producto = productos.findById(productoId)
				.orElseThrow(() -> new NoEncontradoException("producto"));
		if (!producto.getTienda().getId().equals(tiendaId)) {
			throw new NoEncontradoException("producto");
		}
		return producto;
	}
}
