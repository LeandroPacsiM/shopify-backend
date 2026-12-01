import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Info,
  Landmark,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Share2,
  ShoppingBag,
  Store as StoreIcon,
  Tag,
} from 'lucide-react';
import AdminShell from '../../shared/components/AdminShell';

const tarjeta =
  'rounded-xl border border-[#e1e3e5] bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_3px_0_rgba(0,0,0,0.05)]';
const num = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0d5926] text-xs font-bold text-white';

/** Ayuda / Soporte: pasos ordenados para usar el sistema (decisión
 * 2026-11-27, sección nueva en el sidebar principal). Contenido estático
 * real: explica cómo funcionan las sucursales, el inventario, los estados
 * y el flujo de variantes con guía (el asistente está por construirse). */
export default function AyudaPage() {
  return (
    <AdminShell>
      <div className="mx-auto max-w-[860px] space-y-6 pb-16">
        <div>
          <h1 className="m-0 text-xl font-bold tracking-tight text-[#202223]">Ayuda</h1>
          <p className="mt-1 text-sm text-[#6d7175]">
            Aprende a usar el sistema paso a paso: de crear tu tienda a vender.
          </p>
        </div>

        {/* ===== Empieza en 6 pasos ===== */}
        <section className={tarjeta}>
          <h2 className="m-0 mb-4 text-base font-semibold text-[#202223]">Empieza en 7 pasos</h2>
          <ol className="m-0 list-none space-y-4 p-0">
            {[
              {
                t: 'Crea tu tienda',
                d: 'Al registrarte ya creaste la tuya. Tu dirección pública es /t/tu-tienda: ese es el enlace que compartirás con tus clientes.',
                icon: <StoreIcon className="h-4 w-4" />,
              },
              {
                t: 'Crea tus sucursales',
                d: 'Configuración → Sucursales → "+ Sucursal". Una sucursal es el lugar donde guardas mercadería (tu cuarto, tu bodega, tu puesto del mercado). Con nombre y dirección es suficiente.',
                icon: <MapPin className="h-4 w-4" />,
              },
              {
                t: 'Agrega tus productos',
                d: 'Productos → Agregar producto: título, descripción, fotos y precio. Si tu producto viene en tallas o presentaciones, crea sus variantes (ver la guía de variantes abajo).',
                icon: <Tag className="h-4 w-4" />,
              },
              {
                t: 'Registra tu inventario',
                d: 'Productos → Inventario: por cada variante, registra una Entrada con lo que tienes en cada sucursal. Producto sin inventario registrado se muestra "Agotado" en la tienda.',
                icon: <Package className="h-4 w-4" />,
              },
              {
                t: 'Publica y mantén al día',
                d: 'Cuando el producto está Activo, cada Guardar sale vivo en la tienda al instante (precio en la fila, fotos, variantes). El Estado Activo/Borrador decide si el producto existe públicamente.',
                icon: <Check className="h-4 w-4" />,
              },
              {
                t: 'Comparte y vende',
                d: 'Pasa el enlace de tu tienda a tus clientes. Cada pedido llega a Pedidos con su estado (pagado o cancelado) y descuenta el inventario automáticamente.',
                icon: <Share2 className="h-4 w-4" />,
              },
              {
                t: 'Activa tu plan para cobrar',
                d: 'Plan → elige Mensual o Anual. Sin suscripción activa la tienda no vende (el checkout se bloquea). La tienda nueva nace en prueba: actívala cuando estés listo.',
                icon: <Check className="h-4 w-4" />,
              },
            ].map((p, i) => (
              <li key={p.t} className="flex items-start gap-3">
                <span className={num}>{i + 1}</span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#202223]">
                    <span className="text-[#0d5926]">{p.icon}</span>
                    {p.t}
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-[#6d7175]">{p.d}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* ===== Ejemplo ordenado: variantes con guía ===== */}
        <section className={tarjeta}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="m-0 text-base font-semibold text-[#202223]">
              Ejemplo ordenado: zapatillas por talla
            </h2>
            <span className="rounded border border-dashed border-[#d2d5d8] bg-[#fafafa] px-1.5 py-px text-[10px] font-semibold text-[#6d7175]">
              Asistente: próximamente
            </span>
          </div>
          <p className="m-0 mb-4 text-[13px] leading-relaxed text-[#6d7175]">
            Así funcionará el asistente de variantes para que no tengas que crearlas una por una.
            Hoy puedes hacerlo a mano con "Agregar variante"; el asistente lo dejará así de ordenado:
          </p>
          <ol className="m-0 list-none space-y-4 p-0">
            {[
              {
                t: 'Elige el criterio (no escribes nada)',
                d: 'En la tarjeta Variantes: "¿En qué se diferencian?" → elige Talla de calzado (o Talla de ropa, Color, Presentación, Otra…).',
              },
              {
                t: 'Marca los valores que aplican',
                d: 'Aparecen las tallas estándar 38 a 45 como casillas. Marca 38, 39, 40, 41. Si tu criterio es "Otra", escribes tus valores.',
              },
              {
                t: 'Pon un precio base y revisa la vista previa',
                d: 'Un precio para todas (ej. 89.90) y abajo la vista previa: "Se crearán 4 variantes: Talla 38, Talla 39, Talla 40, Talla 41". Cada una lleva el valor como nombre; el código (ej. ZAP-1) solo es respaldo.',
              },
              {
                t: 'Confirma y quedan creadas',
                d: 'El sistema crea las 4 variantes con su inventario en 0 y las deja en la tabla para que ajustes el precio de cada talla directo en la fila (ej. las 40+ valen más).',
              },
              {
                t: 'Registra el stock y a vender',
                d: 'En Inventario, entrada por talla según lo que tienes. La tienda las muestra como opciones para el cliente y descuenta sola cada venta.',
              },
            ].map((p, i) => (
              <li key={p.t} className="flex items-start gap-3">
                <span className={num}>{i + 1}</span>
                <span className="text-[13px] leading-relaxed text-[#6d7175]">
                  <b className="text-[#202223]">{p.t}.</b> {p.d}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* ===== Conceptos en 30 segundos ===== */}
        <section className={tarjeta}>
          <h2 className="m-0 mb-4 text-base font-semibold text-[#202223]">Conceptos en 30 segundos</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              ['Sucursal', 'El lugar donde guardas mercadería. Se crea en Configuración → Sucursales.'],
              ['Inventario', 'Lo que tienes de cada variante en cada sucursal. Entrada = ingresa, Salida = sale, Ajuste = corrige.'],
              ['Existencias / Comprometido / Disponible', 'Existencias = lo físico. Comprometido = apartado por pedidos sin despachar. Disponible = existencias − comprometido, lo que puedes vender.'],
              ['Sin envío', 'El envío es opcional: si el cliente compra sin método, el pedido llega con envío S/ 0.00 y tú coordinas la entrega.'],
              ['Plan', 'Mensual o Anual por tienda. Sin suscripción activa no hay checkout; con deuda, la tienda se congela hasta pagar.'],
              ['Portada', 'La primera foto de la galería. Se cambia arrastrando otra foto a la primera posición.'],
              ['Estado', 'Activo = a la venta. Borrador = no existe para el público. Archivado = retirado, se conserva su historial.'],
              ['Nombre de la variante', 'Cómo llamas a cada versión de tu producto (ej. Talla 38, Rojo). Es opcional: si no pones uno, el sistema genera un código (ej. ZAP-1).'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-lg border border-[#e1e3e5] bg-[#fafafa] p-3.5">
                <p className="m-0 flex items-center gap-1.5 text-xs font-bold text-[#202223]">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#0d5926]" /> {t}
                </p>
                <p className="m-0 mt-1 text-[12px] leading-relaxed text-[#6d7175]">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===== Preguntas frecuentes ===== */}
        <section className={tarjeta}>
          <h2 className="m-0 mb-4 text-base font-semibold text-[#202223]">Preguntas frecuentes</h2>
          <div className="space-y-3">
            {[
              ['¿Por qué mi tienda no recibe pedidos?',
               'Revisa tu Plan: con suscripción pendiente o congelada el checkout se bloquea. Activa o ponte al día y vuelve a probar.'],
              ['¿Necesito crear métodos de envío?',
               'No. Sin métodos, el cliente compra igual con envío S/ 0.00 y tú coordinas la entrega. Créalos solo si quieres ofrecer opciones con precio.'],
              ['¿La verificación en dos pasos es obligatoria?',
               'No, es opcional. Si la activas en Configuración → Seguridad, te pedirá el código al entrar; si no, entras solo con contraseña.'],
              ['¿Cómo hablo con mis clientes o con la plataforma?',
               'En Chat: la pestaña de clientes trae las conversaciones de tu vitrina en tiempo real; la de plataforma te conecta con nosotros.'],
              ['¿Por qué mi producto sale "Agotado"?',
               'Porque no tiene inventario registrado (o llegó a 0). Ve a Productos → Inventario y registra una Entrada con lo que tienes.'],
              ['¿Por qué no puedo eliminar un producto?',
               'Porque tiene pedidos asociados: el historial de ventas se protege siempre. Usa Archivar — sale de la tienda sin perder nada.'],
              ['¿El cambio que hice ya está en la tienda?',
               'Si el producto está Activo y guardaste, sí: sale al instante. Si está en Borrador, no — aparecerá cuando lo actives.'],
              ['¿Necesito ponerle nombre a cada variante?',
               'No es obligatorio. Sirve para diferenciarlas rápido (ej. Talla 38); si lo dejas vacío, el sistema genera un código solo.'],
              ['¿Qué pasa con el inventario cuando venden?',
               'Se compromete automáticamente al pagarse el pedido y se descuenta cuando despachas. Nada se edita a mano.'],
            ].map(([q, a]) => (
              <div key={q} className="rounded-lg border border-[#e1e3e5] bg-[#fafafa] p-3.5">
                <p className="m-0 text-xs font-bold text-[#202223]">{q}</p>
                <p className="m-0 mt-1 text-[12px] leading-relaxed text-[#6d7175]">{a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ===== Accesos rápidos ===== */}
        <section className={tarjeta}>
          <h2 className="m-0 mb-4 text-base font-semibold text-[#202223]">Accesos rápidos</h2>
          <div className="flex flex-wrap gap-2">
            {[
              ['/tienda/productos/nuevo', <Plus size={13} key="i" />, 'Agregar producto'],
              ['/tienda/inventario', <Package size={13} key="i" />, 'Registrar inventario'],
              ['/tienda/configuracion/sucursales', <MapPin size={13} key="i" />, 'Mis sucursales'],
              ['/tienda/pedidos', <ShoppingBag size={13} key="i" />, 'Mis pedidos'],
              ['/tienda/plan', <Landmark size={13} key="i" />, 'Ver mi plan'],
              ['/tienda/chat', <MessageCircle size={13} key="i" />, 'Abrir chat'],
            ].map(([to, icon, label]) => (
              <Fragment key={to as string}>
                <Link
                  to={to as string}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d2d5d8] bg-white px-3 py-1.5 text-xs font-medium text-[#202223] shadow-sm transition hover:bg-[#f6f6f7] hover:text-[#0d5926] no-underline"
                >
                  {icon as React.ReactNode}
                  {label as string}
                </Link>
              </Fragment>
            ))}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
