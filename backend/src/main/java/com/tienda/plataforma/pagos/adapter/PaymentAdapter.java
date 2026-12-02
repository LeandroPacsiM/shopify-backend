package com.tienda.plataforma.pagos.adapter;

import java.math.BigDecimal;

import com.tienda.plataforma.pagos.entity.TiendaPasarela;

/** Contrato por proveedor (RF-PAY-01). Mock primero, Stripe test después. */
public interface PaymentAdapter {

	/** Código de `pasarelas_pago.codigo` que atiende. */
	String codigo();

	CargoResultado autorizar(TiendaPasarela credenciales, BigDecimal monto, String moneda, String idempotencia);

	/** La clave se conserva entre reintentos de la misma solicitud de reembolso. */
	ReembolsoResultado reembolsar(TiendaPasarela credenciales, String transaccionId,
			BigDecimal monto, String idempotencia);

	boolean verificaFirma(TiendaPasarela credenciales, String cuerpo, String firma);

	/** Secreto para confirmar en el front (Payment Element); null si no aplica (mock). */
	default String secretoCliente(TiendaPasarela credenciales, String transaccionExternaId) {
		return null;
	}

	record CargoResultado(String transaccionExternaId, String estadoInicial, String metodo) {
	}

	record ReembolsoResultado(String transaccionExternaId, String estadoInicial) {
	}
}
