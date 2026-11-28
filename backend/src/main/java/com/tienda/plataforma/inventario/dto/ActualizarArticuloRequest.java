package com.tienda.plataforma.inventario.dto;

import jakarta.validation.constraints.NotNull;

/** Actualiza el control de stock de una variante ya creada (edición del
 * producto): permite encender/apagar "Inventario con seguimiento" sin
 * recrear la ficha. */
public record ActualizarArticuloRequest(@NotNull Boolean controlaStock) {
}
