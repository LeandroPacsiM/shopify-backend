---
name: sidebar-admin
description: Contrato del sidebar del admin staff (principal + ajustes). Úsalo antes de tocar AdminShell, SettingsSidebar o las páginas de Configuración/Plan/Equipo.
---

# Sidebar del admin (panel de tienda del storeowner/staff; "admin" aquí
# significa gestión de la tienda, NO el ADMIN plataforma)

## Barra principal (`frontend/src/shared/components/AdminShell.tsx`)

- `MENU` lleva: Inicio, Pedidos, Productos (+ Colecciones, Inventario), Clientes,
  Temas, **Informes y estadísticas** (debajo de Temas) y **Ayuda** (`/tienda/ayuda`,
  página de pasos para usar el sistema, 2026-11-27).
  Plan y Equipo **no** están aquí: viven solo en el sidebar de ajustes.
- Submenú Productos abierto cuando la ruta empieza por `/tienda/productos`,
  `/tienda/colecciones` o `/tienda/inventario` (`enSeccionProductos`); el padre
  se sombrea en toda la sección.
- Ítems del submenú con `px-2` **fijo** en todos: solo cambia fondo/texto del
  activo para que nada se mueva de costado.
- Preferencia de colapso en `localStorage` (`sidebarColapsada`), toggle manual
  y atajo `Ctrl+B`.

## Doble barra (solo ajustes)

- Prop `barraSecundaria` de `AdminShell`: la usan Configuración (`activo="general"`),
  Plan (`activo="plan"`), Equipo (`activo="usuarios"`) y Sucursales
  (`activo="sucursales"`, página `/tienda/configuracion/sucursales`). Nada más.
- Al **entrar** al área de ajustes la principal se contrae; al **salir** se abre
  **siempre** (aunque el colapso fuera manual); moverse entre secciones no la toca.
- La memoria vive en `sessionStorage` (`ajustesBarra`), no en refs: cada página
  remonta el shell al navegar y los refs se pierden.

## Sidebar de ajustes (`frontend/src/shared/components/SettingsSidebar.tsx`)

- 6 ítems: General, Plan, Usuarios y Sucursales con link real; Pagos y
  Envío y entrega como `span` deshabilitado con `title="… (disponible próximamente)"`
  y pill "Próximamente". Nunca un `a[href="#"]`.
- Sucursales (`SucursalesPage.tsx`, espejo de Shopify): lista real de ubicaciones
  con nombre + dirección opcional + badge Estado (Activa/Inactiva), buscador y
  formulario de creación (+ Sucursal) que guarda por `POST /api/tienda/inventario/ubicaciones`
  (acepta direccion/ciudad/pais). Edición y desactivación aún no existen en el back.
- Badge con datos reales: `letrasTienda(nombre)` + `colorPrincipal` (fallback `#303030`)
  + `{slug}.mitienda.com`. Sin datos de ejemplo.
- Buscador filtra los 6 ítems (estado local, sin backend).

## Reglas visuales

- Estructura de capturas Shopify/Stitch como referencia, nunca sus colores:
  nada de `#008060`/emerald; éxito existente `#0d5926`, tokens de `index.css`.
- Controles sin backend (contacto, moneda, región, unidades, zona horaria):
  deshabilitados con tooltip, nunca fingen guardar. `Guardar cambios` solo persiste
  lo real (`PATCH /api/tienda/tienda`: nombre, descripción, logo, banner, color).
