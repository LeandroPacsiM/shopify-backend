package com.tienda.plataforma.tenants.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tienda.plataforma.shared.exception.NoEncontradoException;
import com.tienda.plataforma.tenants.dto.ClienteAdminResponse;
import com.tienda.plataforma.tenants.entity.Cliente;
import com.tienda.plataforma.tenants.repository.ClienteRepository;
import com.tienda.plataforma.venta.repository.PedidoRepository;

/**
 * Lectura de CUSTOMERS para el owner/staff (su tienda). Solo lectura: la
 * cuenta la crea el propio cliente en la vitrina; el hash nunca sale.
 */
@Service
public class ClienteAdminService {

	private final ClienteRepository clientes;
	private final PedidoRepository pedidos;

	public ClienteAdminService(ClienteRepository clientes, PedidoRepository pedidos) {
		this.clientes = clientes;
		this.pedidos = pedidos;
	}

	@Transactional(readOnly = true)
	public List<ClienteAdminResponse> listar(Long tiendaId) {
		return clientes.findByTiendaIdOrderByCreadoEnDesc(tiendaId).stream()
				.map(this::responder).toList();
	}

	@Transactional(readOnly = true)
	public ClienteAdminResponse detalle(Long tiendaId, Long clienteId) {
		Cliente cliente = clientes.findById(clienteId)
				.filter(c -> c.getTienda().getId().equals(tiendaId))
				.orElseThrow(() -> new NoEncontradoException("cliente"));
		return responder(cliente);
	}

	private ClienteAdminResponse responder(Cliente c) {
		return new ClienteAdminResponse(c.getId(), c.getEmail(), c.getNombre(), c.getApellido(),
				c.getTelefono(), c.getAceptaMarketing(), c.getCreadoEn(),
				pedidos.findByClienteId(c.getId()).size());
	}
}
