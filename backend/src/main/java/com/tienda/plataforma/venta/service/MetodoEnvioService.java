package com.tienda.plataforma.venta.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.tenants.entity.Tienda;
import com.tienda.plataforma.tenants.repository.TiendaRepository;
import com.tienda.plataforma.venta.dto.CrearMetodoEnvioRequest;
import com.tienda.plataforma.venta.dto.MetodoEnvioResponse;
import com.tienda.plataforma.venta.entity.MetodoEnvio;
import com.tienda.plataforma.venta.repository.MetodoEnvioRepository;

/** Catálogo de métodos de envío por tienda (el checkout solo permite activos). */
@Service
public class MetodoEnvioService {

	private final MetodoEnvioRepository metodos;
	private final TiendaRepository tiendas;

	public MetodoEnvioService(MetodoEnvioRepository metodos, TiendaRepository tiendas) {
		this.metodos = metodos;
		this.tiendas = tiendas;
	}

	@Transactional
	public MetodoEnvioResponse crear(Long tiendaId, CrearMetodoEnvioRequest req) {
		Tienda tienda = tiendas.findById(tiendaId)
				.orElseThrow(() -> new NoEncontradoException("tienda"));
		MetodoEnvio m = new MetodoEnvio();
		m.setTienda(tienda);
		m.setNombre(req.nombre().trim());
		m.setDescripcion(req.descripcion() == null || req.descripcion().isBlank() ? null
				: req.descripcion().trim());
		m.setPrecio(req.precio());
		m.setActivo(true);
		metodos.save(m);
		return new MetodoEnvioResponse(m.getId(), m.getNombre(), m.getDescripcion(), m.getPrecio());
	}
}
