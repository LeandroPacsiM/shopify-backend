package com.tienda.plataforma.tenants.service;

import java.time.Instant;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tienda.plataforma.catalogo.service.ProductoService;
import com.tienda.plataforma.shared.auditoria.AuditoriaService;
import com.tienda.plataforma.shared.exception.ConflictoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.shared.exception.SolicitudInvalidaException;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.entity.TiendaImagen;
import com.tienda.plataforma.tenants.repository.TiendaImagenRepository;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

/**
 * Configuración de la tienda (Fase store-owner): leer y editar datos
 * básicos. El slug es inmutable (identidad del tenant en
 * `X-Tienda-Slug`); solo nombre y descripción se editan.
 */
@Service
public class TiendaConfigService {

	/** Plantillas de vitrina instaladas. */
	public static final java.util.Set<String> PLANTILLAS = java.util.Set.of("gummi", "indice");

	/** Espacios de imagen del editor de temas (V39): solo subida de
	 * archivos — el sistema no acepta imágenes por URL. `logo` y `banner`
	 * también actualizan las columnas de la tienda (campos ya leídos por
	 * la vitrina). */
	public static final Set<String> IMAGENES_TEMA = Set.of(
			"logo", "banner",
			"divisor", "testimonio",
			"salud_tall", "salud_top", "salud_bottom",
			"resena", "noticia_1", "noticia_2", "noticia_3",
			"galeria_1", "galeria_2", "galeria_3", "galeria_4", "galeria_5");

	private final TiendaRepository tiendas;
	private final AuditoriaService auditoria;
	private final TiendaImagenRepository imagenes;
	private final ObjectMapper json = new ObjectMapper();

	public TiendaConfigService(TiendaRepository tiendas, AuditoriaService auditoria,
			TiendaImagenRepository imagenes) {
		this.tiendas = tiendas;
		this.auditoria = auditoria;
		this.imagenes = imagenes;
	}

	@Transactional(readOnly = true)
	public Tienda leer(Long tiendaId) {
		return tiendas.findById(tiendaId)
				.orElseThrow(() -> new NoEncontradoException("tienda"));
	}

	@Transactional(readOnly = true)
	public Tienda leerPorSlug(String slug) {
		return tiendas.findBySlug(slug.trim().toLowerCase())
				.orElseThrow(() -> new NoEncontradoException("tienda"));
	}

	@Transactional
	public Tienda actualizar(Long tiendaId, String nombre, String descripcion,
			String logoUrl, String bannerUrl, String colorPrincipal) {
		Tienda tienda = tiendas.findById(tiendaId)
				.orElseThrow(() -> new NoEncontradoException("tienda"));
		boolean cambia = false;
		if (nombre != null) {
			String limpio = nombre.trim();
			if (limpio.isEmpty() || limpio.length() > 255) {
				throw new SolicitudInvalidaException("nombre inválido");
			}
			if (!limpio.equals(tienda.getNombre())) {
				tienda.setNombre(limpio);
				cambia = true;
			}
		}
		if (descripcion != null) {
			String limpio = descripcion.trim();
			if (limpio.length() > 255) {
				throw new SolicitudInvalidaException("descripción muy larga");
			}
			String valor = limpio.isEmpty() ? null : limpio;
			if (valor == null ? tienda.getDescripcion() != null
					: !valor.equals(tienda.getDescripcion())) {
				tienda.setDescripcion(valor);
				cambia = true;
			}
		}
		if (logoUrl != null) {
			String valor = normalizarUrl(logoUrl, "logo inválido");
			if (valor == null ? tienda.getLogoUrl() != null
					: !valor.equals(tienda.getLogoUrl())) {
				tienda.setLogoUrl(valor);
				cambia = true;
			}
		}
		if (bannerUrl != null) {
			String valor = normalizarUrl(bannerUrl, "banner inválido");
			if (valor == null ? tienda.getBannerUrl() != null
					: !valor.equals(tienda.getBannerUrl())) {
				tienda.setBannerUrl(valor);
				cambia = true;
			}
		}
		if (colorPrincipal != null) {
			String limpio = colorPrincipal.trim().toLowerCase();
			if (!limpio.matches("^#[0-9a-f]{6}$")) {
				throw new SolicitudInvalidaException("color inválido (usa #rrggbb)");
			}
			if (!limpio.equals(tienda.getColorPrincipal())) {
				tienda.setColorPrincipal(limpio);
				cambia = true;
			}
		}
		if (nombre == null && descripcion == null && logoUrl == null
				&& bannerUrl == null && colorPrincipal == null) {
			throw new SolicitudInvalidaException("nada que actualizar");
		}
		if (cambia) {
			tiendas.save(tienda);
			auditoria.registrar("tiendas", tienda.getId(), "tienda.actualizar");
		}
		return tienda;
	}

	/** URLs opcionales: vacío limpia, si hay valor debe ser https corta. */
	private String normalizarUrl(String crudo, String mensaje) {
		String limpio = crudo.trim();
		if (limpio.isEmpty()) {
			return null;
		}
		if (limpio.length() > 500
				|| !(limpio.startsWith("https://") || limpio.startsWith("http://"))) {
			throw new SolicitudInvalidaException(mensaje);
		}
		return limpio;
	}

	/**
	 * Tema del editor (plantillas instaladas: `gummi`, `indice`). `config`
	 * reemplaza el JSON completo: debe ser objeto y pesar menos de 20 KB.
	 */
	@Transactional
	public Tienda actualizarTema(Long tiendaId, String templateId, String config) {
		Tienda tienda = tiendas.findById(tiendaId)
				.orElseThrow(() -> new NoEncontradoException("tienda"));
		boolean cambia = false;
		if (templateId != null) {
			String limpio = templateId.trim().toLowerCase();
			if (!PLANTILLAS.contains(limpio)) {
				throw new SolicitudInvalidaException("plantilla desconocida");
			}
			if (!limpio.equals(tienda.getTemplateId())) {
				tienda.setTemplateId(limpio);
				cambia = true;
			}
		}
		if (config != null) {
			String limpio = validarTemaConfig(config);
			if (!limpio.equals(tienda.getTemaConfig())) {
				tienda.setTemaConfig(limpio);
				cambia = true;
			}
		}
		if (templateId == null && config == null) {
			throw new SolicitudInvalidaException("nada que actualizar");
		}
		if (cambia) {
			tiendas.save(tienda);
			auditoria.registrar("tiendas", tienda.getId(), "tienda.tema_actualizar");
		}
		return tienda;
	}

	private String validarTemaConfig(String config) {
		String limpio = config.trim();
		if (limpio.isEmpty() || limpio.length() > 20000) {
			throw new SolicitudInvalidaException("tema inválido");
		}
		try {
			Map<String, Object> mapa = json.readValue(limpio,
					new TypeReference<Map<String, Object>>() {
					});
			if (mapa == null) {
				throw new SolicitudInvalidaException("tema inválido");
			}
		} catch (JsonProcessingException e) {
			throw new SolicitudInvalidaException("tema inválido (JSON)");
		}
		return limpio;
	}

	/** Config parseada para la vitrina pública; si está corrupta, `{}`. */
	public Map<String, Object> temaPublico(Tienda tienda) {
		try {
			Map<String, Object> mapa = json.readValue(tienda.getTemaConfig(),
					new TypeReference<Map<String, Object>>() {
					});
			return mapa == null ? Map.of() : mapa;
		} catch (JsonProcessingException e) {
			return Map.of();
		}
	}

	/** Sube (o reemplaza) la imagen de un espacio del editor (V39).
	 * Solo archivos: JPEG/PNG/WebP verificados por bytes mágicos, máx 2 MB.
	 * Para logo/banner también actualiza la columna de la tienda que la
	 * vitrina lee. Devuelve la URL pública de servido. */
	@Transactional
	public String subirImagenTema(Long tiendaId, String clave, byte[] datos) {
		Tienda tienda = tiendas.findById(tiendaId)
				.orElseThrow(() -> new NoEncontradoException("tienda"));
		if (!IMAGENES_TEMA.contains(clave)) {
			throw new SolicitudInvalidaException("espacio de imagen desconocido");
		}
		if (datos == null || datos.length == 0) {
			throw new SolicitudInvalidaException("archivo vacío");
		}
		if (datos.length > ProductoService.TAMANO_MAX_IMAGEN) {
			throw new SolicitudInvalidaException("imagen muy pesada (máximo 2 MB)");
		}
		String mime = ProductoService.mimePorContenido(datos);
		if (mime == null) {
			throw new SolicitudInvalidaException("tipo de imagen no permitido (solo JPEG, PNG o WebP)");
		}
		TiendaImagen imagen = imagenes.findByTiendaIdAndClave(tiendaId, clave).orElse(null);
		if (imagen == null) {
			imagen = new TiendaImagen();
			imagen.setTienda(tienda);
			imagen.setClave(clave);
			imagen.setCreadoEn(Instant.now());
		}
		imagen.setDatos(datos);
		imagen.setMime(mime);
		imagen.setActualizadoEn(Instant.now());
		String url = "/api/storefront/" + tienda.getSlug() + "/tema/imagenes/" + clave
				+ "?v=" + imagen.getActualizadoEn().getEpochSecond();
		imagen.setUrl(url);
		imagenes.save(imagen);
		if ("logo".equals(clave)) {
			tienda.setLogoUrl(url);
		} else if ("banner".equals(clave)) {
			tienda.setBannerUrl(url);
		}
		tiendas.save(tienda);
		auditoria.registrar("tiendas", tienda.getId(), "tienda.imagen_tema." + clave);
		return url;
	}

	/** Quita la imagen del espacio (la plantilla vuelve a mostrarse). */
	@Transactional
	public void quitarImagenTema(Long tiendaId, String clave) {
		tiendas.findById(tiendaId).orElseThrow(() -> new NoEncontradoException("tienda"));
		if (!IMAGENES_TEMA.contains(clave)) {
			throw new SolicitudInvalidaException("espacio de imagen desconocido");
		}
		imagenes.findByTiendaIdAndClave(tiendaId, clave).ifPresent(imagenes::delete);
		if ("logo".equals(clave)) {
			Tienda tienda = tiendas.findById(tiendaId).orElseThrow();
			tienda.setLogoUrl(null);
			tiendas.save(tienda);
		} else if ("banner".equals(clave)) {
			Tienda tienda = tiendas.findById(tiendaId).orElseThrow();
			tienda.setBannerUrl(null);
			tiendas.save(tienda);
		}
		auditoria.registrar("tiendas", tiendaId, "tienda.imagen_tema_quitar." + clave);
	}

	/** Binario de la imagen del tema (público, servido con caché). */
	@Transactional(readOnly = true)
	public record BinarioTema(byte[] datos, String mime) {
	}

	@Transactional(readOnly = true)
	public BinarioTema binarioTema(String slug, String clave) {
		Tienda tienda = tiendas.findBySlug(slug.trim().toLowerCase())
				.orElseThrow(() -> new NoEncontradoException("tienda"));
		if (!IMAGENES_TEMA.contains(clave)) {
			throw new NoEncontradoException("imagen");
		}
		TiendaImagen imagen = imagenes.findByTiendaIdAndClave(tienda.getId(), clave)
				.orElseThrow(() -> new NoEncontradoException("imagen"));
		return new BinarioTema(imagen.getDatos(), imagen.getMime());
	}
}
