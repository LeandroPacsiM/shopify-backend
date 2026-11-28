package com.tienda.plataforma.inventario.service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.catalogo.entity.ProductoVariante;
import com.tienda.plataforma.catalogo.repository.ProductoVarianteRepository;
import com.tienda.plataforma.inventario.dto.ArticuloResponse;
import com.tienda.plataforma.inventario.dto.ActualizarArticuloRequest;
import com.tienda.plataforma.inventario.dto.CrearArticuloRequest;
import com.tienda.plataforma.inventario.dto.CrearUbicacionRequest;
import com.tienda.plataforma.inventario.dto.MovimientoStockRequest;
import com.tienda.plataforma.inventario.dto.NivelResponse;
import com.tienda.plataforma.inventario.dto.UbicacionResponse;
import com.tienda.plataforma.inventario.entity.ArticuloInventario;
import com.tienda.plataforma.inventario.entity.MovimientoInventario;
import com.tienda.plataforma.inventario.entity.NivelInventario;
import com.tienda.plataforma.inventario.entity.Ubicacion;
import com.tienda.plataforma.inventario.repository.ArticuloInventarioRepository;
import com.tienda.plataforma.inventario.repository.MovimientoInventarioRepository;
import com.tienda.plataforma.inventario.repository.NivelInventarioRepository;
import com.tienda.plataforma.inventario.repository.UbicacionRepository;
import com.tienda.plataforma.shared.exception.ConflictoException;
import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.tenants.repository.TiendaRepository;

/**
 * RF-ADMIN-02: stock por ubicación con bloqueo. Entradas, salidas y ajustes
 * mueven `disponible`; `reservado` solo lo toca el flujo de pedidos
 * (reserva al confirmar, salida al despachar, liberación al cancelar).
 */
@Service
public class InventarioAdminService {

	private final UbicacionRepository ubicaciones;
	private final ArticuloInventarioRepository articulos;
	private final NivelInventarioRepository niveles;
	private final MovimientoInventarioRepository movimientos;
	private final ProductoVarianteRepository variantes;
	private final TiendaRepository tiendas;

	public InventarioAdminService(UbicacionRepository ubicaciones,
			ArticuloInventarioRepository articulos, NivelInventarioRepository niveles,
			MovimientoInventarioRepository movimientos, ProductoVarianteRepository variantes,
			TiendaRepository tiendas) {
		this.ubicaciones = ubicaciones;
		this.articulos = articulos;
		this.niveles = niveles;
		this.movimientos = movimientos;
		this.variantes = variantes;
		this.tiendas = tiendas;
	}

	@Transactional(readOnly = true)
	public List<UbicacionResponse> ubicaciones(Long tiendaId) {
		return ubicaciones.findByTiendaId(tiendaId).stream()
				.map(u -> new UbicacionResponse(u.getId(), u.getNombre(), u.getDireccion(),
						u.getCiudad(), u.getPais(), u.getActivo()))
				.toList();
	}

	@Transactional
	public UbicacionResponse crearUbicacion(Long tiendaId, CrearUbicacionRequest req) {
		Ubicacion ubicacion = new Ubicacion();
		ubicacion.setTienda(tiendas.findById(tiendaId)
				.orElseThrow(() -> new NoEncontradoException("tienda")));
		ubicacion.setNombre(req.nombre().trim());
		ubicacion.setDireccion(vacioANulo(req.direccion()));
		ubicacion.setCiudad(vacioANulo(req.ciudad()));
		ubicacion.setPais(vacioANulo(req.pais()));
		ubicacion.setActivo(true);
		ubicaciones.save(ubicacion);
		return new UbicacionResponse(ubicacion.getId(), ubicacion.getNombre(), ubicacion.getDireccion(),
				ubicacion.getCiudad(), ubicacion.getPais(), ubicacion.getActivo());
	}

	/** Ficha de inventario inicial de una variante (sin niveles todavía):
	 * permite nacer "sin seguimiento" (controlaStock=false) como Shopify. */
	@Transactional
	public ArticuloResponse crearArticulo(Long tiendaId, CrearArticuloRequest req) {
		ProductoVariante variante = variantes.findById(req.varianteId())
				.orElseThrow(() -> new NoEncontradoException("variante"));
		if (!variante.getProducto().getTienda().getId().equals(tiendaId)) {
			throw new NoEncontradoException("variante");
		}
		if (articulos.findByVarianteId(variante.getId()).isPresent()) {
			throw new ConflictoException("la variante ya tiene ficha de inventario");
		}
		ArticuloInventario articulo = new ArticuloInventario();
		articulo.setVariante(variante);
		articulo.setSku(variante.getSku());
		articulo.setRequiereEnvio(req.requiereEnvio() == null || req.requiereEnvio());
		articulo.setControlaStock(req.controlaStock() == null || req.controlaStock());
		articulos.save(articulo);
		return new ArticuloResponse(articulo.getId(), variante.getId(),
				articulo.getControlaStock(), articulo.getRequiereEnvio());
	}

	/** Lectura de la ficha de inventario de una variante (controlaStock).
	 * Devuelve 404 si no existe ficha. */
	@Transactional(readOnly = true)
	public ArticuloResponse articulo(Long tiendaId, Long varianteId) {
		ProductoVariante variante = variantes.findById(varianteId)
				.orElseThrow(() -> new NoEncontradoException("variante"));
		if (!variante.getProducto().getTienda().getId().equals(tiendaId)) {
			throw new NoEncontradoException("variante");
		}
		ArticuloInventario articulo = articulos.findByVarianteId(variante.getId())
				.orElseThrow(() -> new NoEncontradoException("articulo"));
		return new ArticuloResponse(articulo.getId(), variante.getId(),
				articulo.getControlaStock(), articulo.getRequiereEnvio());
	}

	/** Enciende/apaga "Inventario con seguimiento" en una variante ya creada.
	 * Si no hay ficha, la crea. Al apagar, elimina los niveles (stock deja de
	 * seguirse; la variante vende sin tope, estilo Shopify). */
	@Transactional
	public ArticuloResponse actualizarControlaStock(Long tiendaId, Long varianteId, boolean controlaStock) {
		ProductoVariante variante = variantes.findById(varianteId)
				.orElseThrow(() -> new NoEncontradoException("variante"));
		if (!variante.getProducto().getTienda().getId().equals(tiendaId)) {
			throw new NoEncontradoException("variante");
		}
		ArticuloInventario articulo = articulos.findByVarianteId(variante.getId()).orElse(null);
		if (articulo == null) {
			articulo = new ArticuloInventario();
			articulo.setVariante(variante);
			articulo.setSku(variante.getSku());
			articulo.setRequiereEnvio(true);
		}
		articulo.setControlaStock(controlaStock);
		articulos.save(articulo);
		if (!controlaStock) {
			niveles.findByArticuloId(articulo.getId()).forEach(niveles::delete);
		}
		return new ArticuloResponse(articulo.getId(), variante.getId(),
				articulo.getControlaStock(), articulo.getRequiereEnvio());
	}
	@Transactional(readOnly = true)
	public List<NivelResponse> niveles(Long tiendaId, Long varianteId) {
		return ubicaciones.findByTiendaId(tiendaId).stream()
				.flatMap(u -> niveles.findByUbicacionId(u.getId()).stream())
				.filter(n -> varianteId == null
						|| n.getArticulo().getVariante().getId().equals(varianteId))
				.map(n -> new NivelResponse(n.getId(), n.getArticulo().getVariante().getId(),
						n.getUbicacion().getId(), n.getDisponible(), n.getReservado()))
				.toList();
	}

	@Transactional
	public NivelResponse mover(Long tiendaId, MovimientoStockRequest req) {		String tipo = req.tipo().trim().toLowerCase(Locale.ROOT);
		if (!MovimientoInventario.ENTRADA.equals(tipo)
				&& !MovimientoInventario.SALIDA.equals(tipo)
				&& !MovimientoInventario.AJUSTE.equals(tipo)) {
			throw new ConflictoException("tipo inválido (reserva/liberacion son del flujo de pedidos)");
		}
		if (req.cantidad() == null || req.cantidad() == 0) {
			throw new ConflictoException("cantidad inválida");
		}
		if ((MovimientoInventario.ENTRADA.equals(tipo) || MovimientoInventario.SALIDA.equals(tipo))
				&& req.cantidad() < 0) {
			throw new ConflictoException("entrada/salida con cantidad positiva");
		}
		Ubicacion ubicacion = ubicaciones.findById(req.ubicacionId())
				.orElseThrow(() -> new NoEncontradoException("ubicación"));
		if (!ubicacion.getTienda().getId().equals(tiendaId)) {
			throw new NoEncontradoException("ubicación");
		}
		if (!Boolean.TRUE.equals(ubicacion.getActivo())) {
			throw new ConflictoException("ubicación desactivada");
		}
		ProductoVariante variante = variantes.findById(req.varianteId())
				.orElseThrow(() -> new NoEncontradoException("variante"));
		if (!variante.getProducto().getTienda().getId().equals(tiendaId)) {
			throw new NoEncontradoException("variante");
		}
		ArticuloInventario articulo = articulos.findByVarianteId(variante.getId()).orElse(null);
		if (articulo == null) {
			if (!MovimientoInventario.ENTRADA.equals(tipo)) {
				throw new NoEncontradoException("artículo");
			}
			articulo = new ArticuloInventario();
			articulo.setVariante(variante);
			articulo.setSku(variante.getSku());
			articulo.setRequiereEnvio(true);
			articulo.setControlaStock(true);
			articulos.save(articulo);
		}
		NivelInventario previo = niveles
				.findByArticuloIdAndUbicacionId(articulo.getId(), ubicacion.getId()).orElse(null);
		if (previo == null) {
			if (!MovimientoInventario.ENTRADA.equals(tipo)) {
				throw new ConflictoException("sin stock para mover");
			}
			previo = new NivelInventario();
			previo.setArticulo(articulo);
			previo.setUbicacion(ubicacion);
			previo.setDisponible(0);
			previo.setReservado(0);
			niveles.save(previo);
		}
		NivelInventario nivel = niveles.findConBloqueoById(previo.getId())
				.orElseThrow(() -> new NoEncontradoException("nivel"));
		int nuevoDisponible = MovimientoInventario.SALIDA.equals(tipo)
				? nivel.getDisponible() - req.cantidad()
				: nivel.getDisponible() + req.cantidad();
		if (nuevoDisponible < 0) {
			throw new ConflictoException("sin stock para mover");
		}
		nivel.setDisponible(nuevoDisponible);
		nivel.setActualizadoEn(Instant.now());
		niveles.save(nivel);

		MovimientoInventario movimiento = new MovimientoInventario();
		movimiento.setNivel(nivel);
		movimiento.setTipoMovimiento(tipo);
		movimiento.setCantidad(req.cantidad());
		movimiento.setMotivo(vacioANulo(req.motivo()));
		movimiento.setCreadoEn(Instant.now());
		movimientos.save(movimiento);
		return new NivelResponse(nivel.getId(), variante.getId(), ubicacion.getId(),
				nivel.getDisponible(), nivel.getReservado());
	}

	private String vacioANulo(String valor) {
		if (valor == null || valor.isBlank()) {
			return null;
		}
		return valor.trim();
	}
}
