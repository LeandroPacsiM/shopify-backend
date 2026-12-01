import { Fragment, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Lock,
  Pencil,
  Plus,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { slugActivo } from '../../features/equipo/api';
import {
  archivarProducto,
  asignarImagen,
  crearProducto,
  crearVariante,
  detalleProducto,
  despublicarProducto,
  editarProducto,
  editarVariante,
  eliminarProducto,
  listarImagenes,
  listarVariantes,
  publicarProducto,
  publicarTodo,
  quitarImagen,
  reordenarImagenes,
  slugDesdeTitulo,
  type Imagen,
  type ProductoAdmin,
  type Variante,
} from '../../features/productos/api';
import {
  crearArticulo,
  listarNiveles,
  listarUbicaciones,
  moverStock,
  obtenerArticulo,
  actualizarControlaStock,
  type Nivel,
  type Ubicacion,
} from '../../features/inventario/api';
import AdminShell from '../../shared/components/AdminShell';

/** Subida en curso (o fallida) mostrada bajo la zona de arrastre. */
interface Subida {
  id: number;
  nombre: string;
  tamano: string;
  progreso: number;
  error?: string;
}

/** Foto en cola al crear (aún no hay producto: se suben al Guardar). */
interface Pendiente {
  id: number;
  archivo: File;
  urlPreview: string;
  tamano: string;
}

/** Estilo de tarjeta compartido (única plantilla de producto, V38). */
const tarjeta =
  'rounded-xl border border-[#e1e3e5] bg-white p-4 shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_3px_0_rgba(0,0,0,0.05)]';
const inputClaro =
  'w-full rounded-lg border border-[#c9cccf] bg-white px-3 py-2 text-xs text-[#303030] outline-none transition placeholder:text-[#9aa0a6] hover:border-[#8c9196] focus:border-[#303030]';
const PROXIMAMENTE = 'Disponible próximamente';

/** Tipos aceptados (V34); se verifica además por bytes mágicos en el back. */
const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
const EXT_IMAGEN = ['.jpg', '.jpeg', '.png', '.webp'];

function tamanoLegible(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function numeroSeguro(v: string): string {
  return v.replace(/[^0-9,.-]/g, '');
}

/** Pill "Próximamente": marca visual de lo mock, igual en crear y editar. */
function PillProximo() {
  return (
    <span className="rounded border border-dashed border-[#d2d5d8] bg-[#fafafa] px-1.5 py-px text-[10px] font-semibold text-[#6d7175]">
      Próximamente
    </span>
  );
}

/**
 * PLANTILLA ÚNICA de producto (decisión 2026-11-27): `/tienda/productos/nuevo`
 * y `/tienda/productos/:id` son ESTA MISMA interfaz en dos modos.
 *
 * - modo "crear": formulario vacío; Guardar crea producto + variante por
 *   defecto (precio/SKU) + inventario inicial por sucursal (entradas reales
 *   o ficha sin seguimiento) y navega a la página del producto.
 * - modo "editar": carga el producto; Guardar guarda borrador, Publicar
 *   cambios (n) publica todo, galería real con subida de archivos y portada
 *   implícita (arrastrar a la primera posición), variantes con edición inline.
 *
 * Los controles sin backend van deshabilitados con pill "Próximamente" —
 * nunca fingen guardar.
 */
export default function FormularioProducto({ modo }: { modo: 'crear' | 'editar' }) {
  const esEditar = modo === 'editar';
  const { accessToken, restaurando } = useAuth();
  const params = useParams();
  const nav = useNavigate();
  const productoId = esEditar ? Number(params.id ?? '') : 0;

  // ---------- Datos del producto ----------
  const [producto, setProducto] = useState<ProductoAdmin | null>(null);
  const [titulo, setTitulo] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [descripcion, setDescripcion] = useState('');
  const [activo, setActivo] = useState(true); // solo crear: publicar al guardar

  // ---------- Variantes (editar: tabla; crear: precio de la por defecto) ----------
  const [variantes, setVariantes] = useState<Variante[]>([]);
  const [sku, setSku] = useState('');
  const [precio, setPrecio] = useState('');
  const [costo, setCosto] = useState('');
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [editSku, setEditSku] = useState('');
  const [editPrecio, setEditPrecio] = useState('');
  const [editCosto, setEditCosto] = useState('');
  const [editActiva, setEditActiva] = useState(true);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  // ---------- Multimedia ----------
  const [imagenes, setImagenes] = useState<Imagen[]>([]);
  const [subidas, setSubidas] = useState<Subida[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const [pendientes, setPendientes] = useState<Pendiente[]>([]); // solo crear
  const xhrs = useRef(new Map<number, XMLHttpRequest>());
  const inputArchivo = useRef<HTMLInputElement>(null);
  const seqSubida = useRef(0);
  // Reordenar galería (V38): portada = primera por posición.
  const [arrastrandoImgId, setArrastrandoImgId] = useState<number | null>(null);
  const [soltarEnId, setSoltarEnId] = useState<number | null>(null);
  const [reordenando, setReordenando] = useState(false);

  // ---------- Inventario (real en ambos modos) ----------
  const [sucursales, setSucursales] = useState<Ubicacion[]>([]);
  const [niveles, setNiveles] = useState<Nivel[]>([]);
  const [cantidades, setCantidades] = useState<Record<number, string>>({});
  const [conSeguimiento, setConSeguimiento] = useState(true); // solo crear
  const [conSeguimientoEdicion, setConSeguimientoEdicion] = useState(true); // solo editar
  const [mostrarTodasSucursales, setMostrarTodasSucursales] = useState(false);

  // ---------- UI común ----------
  const [guardandoDatos, setGuardandoDatos] = useState(false);
  const [guardandoCreacion, setGuardandoCreacion] = useState(false); // solo crear
  const [asignandoId, setAsignandoId] = useState<number | null>(null);
  /** Dropdowns de acciones (editar): Más acciones y Estado. */
  const [accionesAbiertas, setAccionesAbiertas] = useState(false);
  const [estadoAbierto, setEstadoAbierto] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  /** Selector de sucursal para la columna Disponible (null = todas). */
  const [sucursalTabla, setSucursalTabla] = useState<number | null>(null);
  const [precioInline, setPrecioInline] = useState<{ id: number; valor: string } | null>(null);
  const [precioGuardando, setPrecioGuardando] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(esEditar);
  /** Última copia guardada (para la barra "Cambios no guardados"). */
  const [guardado, setGuardado] = useState({ titulo: '', descripcion: '' });
  const slugTienda = slugActivo();

  useEffect(() => {
    if (!accessToken) return;
    listarUbicaciones(accessToken)
      .then((l) => setSucursales(l.filter((u) => u.activo)))
      .catch(() => setSucursales([]));
    if (!esEditar) return;
    listarNiveles(accessToken)
      .then(setNiveles)
      .catch(() => setNiveles([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    if (!esEditar) return;
    if (!accessToken || !productoId) {
      setCargando(false);
      return;
    }
    Promise.all([
      detalleProducto(accessToken, productoId),
      listarVariantes(accessToken, productoId),
      listarImagenes(accessToken, productoId),
    ])
      .then(([p, vs, imgs]) => {
        setProducto(p);
        setTitulo(p.titulo);
        setDescripcion(p.descripcion ?? '');
        // Snapshot para la barra flotante: al cargar NO hay cambios sin guardar.
        setGuardado({ titulo: p.titulo, descripcion: p.descripcion ?? '' });
        setVariantes(vs);
        setImagenes(imgs);
        if (esEditar && vs.length > 0) {
          obtenerArticulo(accessToken, vs[0].id)
            .then((a) => setConSeguimientoEdicion(a.controlaStock))
            .catch(() => setConSeguimientoEdicion(true));
        }
        setError(null);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No se pudo cargar'))
      .finally(() => setCargando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, esEditar, productoId]);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;
  if (esEditar && !productoId) return <Navigate to="/tienda/productos" replace />;

  async function recargar() {
    const t = accessToken as string;
    const [p, vs, imgs] = await Promise.all([
      detalleProducto(t, productoId),
      listarVariantes(t, productoId),
      listarImagenes(t, productoId),
    ]);
    setProducto(p);
    setTitulo(p.titulo);
    setDescripcion(p.descripcion ?? '');
    setGuardado({ titulo: p.titulo, descripcion: p.descripcion ?? '' });
    setVariantes(vs);
    setImagenes(imgs);
  }

  /** Título que autogenera slug mientras el usuario no lo toque (crear). */
  function onTitulo(v: string) {
    setTitulo(v);
    if (!esEditar && !slugManual) setSlug(slugDesdeTitulo(v));
  }

  // ===================== CREAR: guardado completo =====================

  /** Sube un archivo ya creado el producto; resuelve con la Imagen. */
  function subirAsync(t: string, pid: number, archivo: File, sid: number): Promise<Imagen> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhrs.current.set(sid, xhr);
      xhr.open('POST', `/api/tienda/productos/${pid}/imagenes/archivo`);
      xhr.setRequestHeader('Authorization', `Bearer ${t}`);
      const s = slugActivo();
      if (s) xhr.setRequestHeader('X-Tienda-Slug', s);
      xhr.withCredentials = true;
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const pct = Math.round((ev.loaded / ev.total) * 100);
          setSubidas((prev) => prev.map((x) => (x.id === sid ? { ...x, progreso: pct } : x)));
        }
      };
      xhr.onload = () => {
        xhrs.current.delete(sid);
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText) as Imagen);
          } catch {
            reject(new Error('Respuesta inválida del servidor'));
          }
        } else {
          let m = `No se pudo subir (HTTP ${xhr.status})`;
          try {
            const d = JSON.parse(xhr.responseText) as { mensaje?: unknown };
            if (typeof d?.mensaje === 'string' && d.mensaje) m = d.mensaje;
          } catch { /* conserva el genérico */ }
          reject(new Error(m));
        }
      };
      xhr.onerror = () => {
        xhrs.current.delete(sid);
        reject(new Error('Sin conexión con el servidor'));
      };
      xhr.onabort = () => {
        xhrs.current.delete(sid);
        reject(new Error('Subida cancelada'));
      };
      const fd = new FormData();
      fd.append('archivo', archivo);
      xhr.send(fd);
    });
  }

  /** Saca una foto de la cola (crear) y libera su vista previa. */
  function onQuitarPendiente(id: number) {
    setPendientes((prev) => {
      const p = prev.find((x) => x.id === id);
      if (p) URL.revokeObjectURL(p.urlPreview);
      return prev.filter((x) => x.id !== id);
    });
  }

  async function crearAhora() {
    setMsg(null);
    setError(null);
    const valor = Number(precio.replace(',', '.'));
    if (!Number.isFinite(valor) || valor < 0) {
      setError('Precio inválido.');
      return;
    }
    if (!slug.trim()) {
      setError('Falta la dirección (slug).');
      return;
    }
    setGuardandoCreacion(true);
    try {
      const t = accessToken as string;
      const p = await crearProducto(t, {
        titulo: titulo.trim(),
        slug: slug.trim().toLowerCase(),
        descripcion: descripcion.trim() || undefined,
      });
      const v = await crearVariante(t, p.id, { sku: sku.trim() || undefined, precio: valor });

      // Fotos en cola: subida binaria real, ahora que existe el producto.
      const fallosFotos: string[] = [];
      for (const pend of pendientes) {
        const sid = ++seqSubida.current;
        setSubidas((prev) => [...prev, {
          id: sid, nombre: pend.archivo.name, tamano: pend.tamano, progreso: 0,
        }]);
        try {
          await subirAsync(t, p.id, pend.archivo, sid);
          URL.revokeObjectURL(pend.urlPreview);
        } catch (err: unknown) {
          fallosFotos.push(pend.archivo.name);
          setSubidas((prev) => prev.map((x) => (x.id === sid
            ? { ...x, error: err instanceof Error ? err.message : 'No se pudo subir' } : x)));
        }
      }
      setPendientes([]);

      // Inventario inicial REAL por sucursal (estilo Shopify):
      // seguimiento OFF → ficha sin control (vende sin tope);
      // seguimiento ON → entrada por cada sucursal con cantidad > 0
      // (todo en 0 nace agotado, como Shopify).
      const fallos: string[] = [];
      if (!conSeguimiento) {
        try {
          await crearArticulo(t, { varianteId: v.id, controlaStock: false });
        } catch {
          fallos.push('la ficha sin seguimiento');
        }
      } else {
        for (const s of sucursales) {
          const cant = Number((cantidades[s.id] ?? '0').replace(',', '.')) || 0;
          if (!Number.isInteger(cant) || cant <= 0) continue;
          try {
            await moverStock(t, {
              varianteId: v.id,
              ubicacionId: s.id,
              tipo: 'entrada',
              cantidad: cant,
              motivo: 'Inventario inicial',
            });
          } catch {
            fallos.push(s.nombre);
          }
        }
      }

      if (fallos.length > 0 || fallosFotos.length > 0) {
        const partes: string[] = [];
        if (fallos.length > 0) partes.push(`inventario en ${fallos.join(', ')}`);
        if (fallosFotos.length > 0) partes.push(`fotos: ${fallosFotos.join(', ')}`);
        setError(
          `El producto y la variante se crearon, pero falló ${partes.join(' y ')}. ` +
            'Revísalo en Productos → Inventario y en la galería del producto; puedes corregirlo ahí.',
        );
        return;
      }
      if (activo) {
        await publicarProducto(t, p.id);
      }
      nav(`/tienda/productos/${p.id}`, { replace: true });
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo crear';
      setError(/slug en uso/i.test(m) ? 'Esa dirección ya existe, prueba otra.' : m);
    } finally {
      setGuardandoCreacion(false);
    }
  }

  // ===================== EDITAR: borrador → publicar =====================

  /** Guarda título + descripción. Simplificación estilo Shopify (2026-11-27):
   * si el producto está Activo, Guardar sale VIVO en la tienda en el mismo
   * paso (el staging queda como maquinaria interna: publicar arrastra todo). */
  async function persistirDatos() {
    setMsg(null);
    setError(null);
    setGuardandoDatos(true);
    try {
      const p = await editarProducto(accessToken as string, productoId, {
        titulo: titulo.trim(),
        descripcion: descripcion.trim() ? descripcion.trim() : '',
      });
      if (p.estado === 'activo') {
        await publicarTodo(accessToken as string, productoId);
      }
      await recargar();
      setMsg(`“${p.titulo}” guardado${p.estado === 'activo' ? ' y visible en la tienda' : ''}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setGuardandoDatos(false);
    }
  }

  async function onGuardar(e: FormEvent) {
    e.preventDefault();
    if (esEditar) await persistirDatos();
  }

  async function onEstado(accion: 'publicar' | 'archivar' | 'despublicar') {
    setMsg(null);
    setError(null);
    try {
      const p = accion === 'publicar'
        ? await publicarProducto(accessToken as string, productoId)
        : accion === 'archivar'
          ? await archivarProducto(accessToken as string, productoId)
          : await despublicarProducto(accessToken as string, productoId);
      await recargar();
      setMsg(`Ahora está ${p.estado}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar');
    }
  }

  /** Elimina el producto (Más acciones): si tiene pedidos, el back responde
   * 409 con la sugerencia de archivar; aquí se muestra ese mensaje. */
  async function onEliminar() {
    setMsg(null);
    setError(null);
    try {
      await eliminarProducto(accessToken as string, productoId);
      nav('/tienda/productos');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar');
      setAccionesAbiertas(false);
      setConfirmarEliminar(false);
    }
  }

  async function onEditarVariante(e: FormEvent, v: Variante) {
    e.preventDefault();
    setMsg(null);
    setError(null);
    const valor = Number(editPrecio.replace(',', '.'));
    if (!Number.isFinite(valor) || valor < 0) {
      setError('Precio inválido.');
      return;
    }
    const costoValor = editCosto.trim() === '' ? null : Number(editCosto.replace(',', '.'));
    if (costoValor !== null && (!Number.isFinite(costoValor) || costoValor < 0)) {
      setError('Costo inválido (debe ser ≥ 0 o vacío).');
      return;
    }
    setGuardandoEdicion(true);
    try {
      await editarVariante(accessToken as string, productoId, v.id, {
        sku: editSku.trim() || undefined,
        precio: valor,
        costo: costoValor,
        activo: editActiva,
      });
      setEditandoId(null);
      // Estilo Shopify: si el producto está Activo, el cambio sale vivo.
      if (producto?.estado === 'activo') {
        await publicarTodo(accessToken as string, productoId);
      }
      const vs = await listarVariantes(accessToken as string, productoId);
      setVariantes(vs);
      setMsg('Variante actualizada.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar');
    } finally {
      setGuardandoEdicion(false);
    }
  }

  function empezarEdicion(v: Variante) {
    setMsg(null);
    setError(null);
    setEditandoId(v.id);
    setEditSku(v.sku ?? '');
    setEditPrecio(String(v.precio));
    setEditCosto(v.costo != null ? String(v.costo) : '');
    setEditActiva(v.activo);
  }

  async function onAgregarVariante(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    setError(null);
    const valor = Number(precio.replace(',', '.'));
    if (!Number.isFinite(valor) || valor < 0) {
      setError('Precio inválido.');
      return;
    }
    const costoValor = costo.trim() === '' ? null : Number(costo.replace(',', '.'));
    if (costoValor !== null && (!Number.isFinite(costoValor) || costoValor < 0)) {
      setError('Costo inválido (debe ser ≥ 0 o vacío).');
      return;
    }
    try {
      await crearVariante(accessToken as string, productoId, {
        sku: sku.trim() || undefined,
        precio: valor,
        costo: costoValor,
      });
      setSku('');
      setPrecio('');
      setCosto('');
      // Estilo Shopify: variante nueva sale viva si el producto está Activo.
      if (producto?.estado === 'activo') {
        await publicarTodo(accessToken as string, productoId);
      }
      const vs = await listarVariantes(accessToken as string, productoId);
      setVariantes(vs);
      setMsg('Variante agregada.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo agregar');
    }
  }

  // ===================== Multimedia (editar: subida real) =====================

  /** Valida cada archivo (máx 2 MB): en crear va a la cola, en editar se
   * sube al instante con progreso real (XHR). */
  function manejarArchivos(lista: FileList | File[]) {
    const archivos = Array.from(lista);
    if (archivos.length === 0 || !accessToken || (esEditar && !producto)) return;
    setMsg(null);
    setError(null);
    for (const archivo of archivos) {
      const tipoOk = TIPOS_IMAGEN.includes(archivo.type)
        || EXT_IMAGEN.some((ext) => archivo.name.toLowerCase().endsWith(ext));
      const sid = ++seqSubida.current;
      if (!tipoOk) {
        setSubidas((prev) => [...prev, {
          id: sid, nombre: archivo.name, tamano: tamanoLegible(archivo.size),
          progreso: 0, error: 'Tipo no permitido (solo JPEG, PNG o WebP)',
        }]);
        continue;
      }
      if (archivo.size > 2 * 1024 * 1024) {
        setSubidas((prev) => [...prev, {
          id: sid, nombre: archivo.name, tamano: tamanoLegible(archivo.size),
          progreso: 0, error: 'Supera el máximo de 2 MB',
        }]);
        continue;
      }
      if (!esEditar) {
        // CREAR: aún no hay producto; se agrega a la cola con vista previa.
        setPendientes((prev) => [
          ...prev,
          { id: sid, archivo, urlPreview: URL.createObjectURL(archivo), tamano: tamanoLegible(archivo.size) },
        ]);
        continue;
      }
      // EDITAR: subida directa con progreso.
      setSubidas((prev) => [...prev, {
        id: sid, nombre: archivo.name, tamano: tamanoLegible(archivo.size), progreso: 0,
      }]);
      const xhr = new XMLHttpRequest();
      xhrs.current.set(sid, xhr);
      xhr.open('POST', `/api/tienda/productos/${productoId}/imagenes/archivo`);
      xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
      const s = slugActivo();
      if (s) xhr.setRequestHeader('X-Tienda-Slug', s);
      xhr.withCredentials = true;
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const pct = Math.round((ev.loaded / ev.total) * 100);
          setSubidas((prev) => prev.map((x) => (x.id === sid ? { ...x, progreso: pct } : x)));
        }
      };
      xhr.onload = () => {
        xhrs.current.delete(sid);
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const img = JSON.parse(xhr.responseText) as Imagen;
            setImagenes((prev) => [...prev, img]);
            setMsg('Imagen subida.');
          } catch {
            setSubidas((prev) => prev.map((x) => (x.id === sid
              ? { ...x, error: 'Respuesta inválida del servidor' } : x)));
            return;
          }
          setSubidas((prev) => prev.filter((x) => x.id !== sid));
          // Estilo Shopify: sale vivo si el producto está Activo.
          if (producto?.estado === 'activo') {
            void publicarTodo(accessToken as string, productoId)
              .then(() => listarImagenes(accessToken as string, productoId))
              .then(setImagenes)
              .catch(() => {});
          }
        } else {
          let m = `No se pudo subir (HTTP ${xhr.status})`;
          try {
            const d = JSON.parse(xhr.responseText) as { mensaje?: unknown };
            if (typeof d?.mensaje === 'string' && d.mensaje) m = d.mensaje;
          } catch { /* conserva el genérico */ }
          setSubidas((prev) => prev.map((x) => (x.id === sid ? { ...x, error: m } : x)));
        }
      };
      xhr.onerror = () => {
        xhrs.current.delete(sid);
        setSubidas((prev) => prev.map((x) => (x.id === sid
          ? { ...x, error: 'Sin conexión con el servidor' } : x)));
      };
      xhr.onabort = () => {
        xhrs.current.delete(sid);
        setSubidas((prev) => prev.filter((x) => x.id !== sid));
      };
      const fd = new FormData();
      fd.append('archivo', archivo);
      xhr.send(fd);
    }
  }

  function cancelarSubida(sid: number) {
    xhrs.current.get(sid)?.abort();
  }

  async function onQuitarImagen(imgId: number) {
    setError(null);
    try {
      if (!esEditar) {
        onQuitarPendiente(imgId);
        return;
      }
      await quitarImagen(accessToken as string, productoId, imgId);
      // Estilo Shopify: sale vivo si el producto está Activo.
      if (producto?.estado === 'activo') {
        await publicarTodo(accessToken as string, productoId);
      }
      setImagenes(await listarImagenes(accessToken as string, productoId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo quitar');
    }
  }

  /** Asigna la foto a una variante (null = general para todas). */
  async function onAsignarImagen(img: Imagen, varianteId: number | null) {
    if (!esEditar) return;
    if (img.varianteId === varianteId) return;
    setMsg(null);
    setError(null);
    setAsignandoId(img.id);
    try {
      const actualizada = await asignarImagen(accessToken as string, productoId, img.id, varianteId);
      // Estilo Shopify: sale vivo si el producto está Activo.
      if (producto?.estado === 'activo') {
        await publicarTodo(accessToken as string, productoId);
      }
      setImagenes((prev) => prev.map((x) => (x.id === img.id ? actualizada : x)));
      setMsg(varianteId == null ? 'Foto marcada como general.' : 'Foto asignada a la variante.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo asignar');
    } finally {
      setAsignandoId(null);
    }
  }

  /** Suelta una imagen sobre otra (V38): reordena y persiste; la portada
   * es la primera por posición (estilo Shopify, sin marca explícita). */
  async function onSoltarImagen(destino: Imagen) {
    if (arrastrandoImgId == null || arrastrandoImgId === destino.id || reordenando) return;
    const orden = imagenes.map((x) => x.id);
    const desde = orden.indexOf(arrastrandoImgId);
    const hasta = orden.indexOf(destino.id);
    if (desde < 0 || hasta < 0) return;
    orden.splice(hasta, 0, orden.splice(desde, 1)[0]);
    setArrastrandoImgId(null);
    setSoltarEnId(null);
    setMsg(null);
    setError(null);
    setReordenando(true);
    try {
      const lista = await reordenarImagenes(accessToken as string, productoId, orden);
      // Estilo Shopify: el nuevo orden sale vivo si el producto está Activo.
      if (producto?.estado === 'activo') {
        await publicarTodo(accessToken as string, productoId);
      }
      setImagenes(lista);
      setMsg('Galería reordenada. La primera es la portada.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo reordenar');
    } finally {
      setReordenando(false);
    }
  }

  // ===================== Derivados (portada + cambios sin guardar) =====================

  /** Portada efectiva del borrador: la marcada (derivada V38), o la primera. */
  const portadaId = imagenes.find((x) => x.esPortada)?.id ?? imagenes[0]?.id;

  /** Vendible de la variante: en la sucursal elegida o el total de todas. */
  function vendibleEn(v: Variante): number {
    return sucursales.reduce((acc, u) => {
      if (sucursalTabla != null && u.id !== sucursalTabla) return acc;
      const n = niveles.find((x) => x.varianteId === v.id && x.ubicacionId === u.id);
      return acc + ((n?.disponible ?? 0) - (n?.reservado ?? 0));
    }, 0);
  }

  /** Guarda el precio editado directo en la fila (estilo Shopify) y sale vivo. */
  async function guardarPrecioInline(v: Variante) {
    if (!precioInline || precioInline.id !== v.id) return;
    const valor = Number(precioInline.valor.replace(',', '.'));
    setPrecioInline(null);
    if (!Number.isFinite(valor) || valor < 0 || valor === Number(v.precio)) return;
    setPrecioGuardando(v.id);
    setMsg(null);
    setError(null);
    try {
      await editarVariante(accessToken as string, productoId, v.id, {
        sku: v.sku ?? undefined,
        precio: valor,
        costo: v.costo ?? null,
        activo: v.activo,
      });
      if (producto?.estado === 'activo') {
        await publicarTodo(accessToken as string, productoId);
      }
      setVariantes(await listarVariantes(accessToken as string, productoId));
      setMsg('Precio actualizado.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el precio');
    } finally {
      setPrecioGuardando(null);
    }
  }

  /** ¿Hay ediciones sin guardar? (muestra la barra flotante estilo Shopify) */
  function cambiosSinGuardar(): boolean {
    if (!esEditar || !producto) return false;
    return titulo.trim() !== guardado.titulo || descripcion.trim() !== guardado.descripcion;
  }

  /** Margen unitario actual (precio − costo); null cuando no hay costo. */
  function margenDe(v: Variante): number | null {
    if (v.costo == null) return null;
    const m = Number(v.precio) - Number(v.costo);
    return Number.isFinite(m) ? m : null;
  }

  const sinCosto = variantes.filter((v) => v.costo == null);
  const esActivo = producto?.estado === 'activo';
  const guardando = esEditar ? guardandoDatos : guardandoCreacion;

  function setCantidad(ubicacionId: number, delta: number) {
    setCantidades((c) => {
      const actual = Number(c[ubicacionId] ?? '0') || 0;
      return { ...c, [ubicacionId]: String(Math.max(0, actual + delta)) };
    });
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-[1180px]">
        {/* ---------- Breadcrumb + acciones (idéntico en ambos modos) ---------- */}
        <div className="mb-3 flex items-center gap-2 text-xs text-[#5c5f62]">
          <button
            type="button"
            onClick={() => nav('/tienda/productos')}
            aria-label="Volver a productos"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d2d5d8]/60 bg-white text-[#202223] shadow-sm transition hover:bg-[#f6f6f7]"
          >
            <ArrowLeft size={16} />
          </button>
          <Tag size={14} className="text-[#565d6d]" />
          <Link to="/tienda/productos" className="text-[#5c5f62] no-underline hover:underline">
            Productos
          </Link>
          <span className="text-[#9aa0a6]">/</span>
          <span className="max-w-[320px] truncate font-medium text-[#202223]">
            {esEditar ? (titulo || 'Producto') : 'Agregar producto'}
          </span>

          {/* Más acciones (editar): Archivar y Eliminar producto */}
          {esEditar && (
            <div className="relative ml-auto">
              <button
                type="button"
                onClick={() => {
                  setAccionesAbiertas((v) => !v);
                  setConfirmarEliminar(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#d2d5d8] bg-white px-3 py-1.5 text-xs font-medium text-[#202223] shadow-sm transition hover:bg-[#f6f6f7]"
              >
                Más acciones
                <ChevronDown size={14} className={`transition-transform ${accionesAbiertas ? 'rotate-180' : ''}`} />
              </button>
              {accionesAbiertas && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setAccionesAbiertas(false)} />
                  <div className="absolute right-0 z-20 mt-1 w-72 rounded-xl border border-[#e1e3e5] bg-white p-1.5 shadow-lg">
                    {confirmarEliminar ? (
                      <div className="p-2.5">
                        <p className="m-0 text-xs font-semibold text-[#d72c0d]">¿Eliminar este producto?</p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#6d7175]">
                          Se borra junto con sus variantes, inventario y galería. Si tiene pedidos
                          asociados, la plataforma lo bloqueará: en ese caso archívalo.
                        </p>
                        <div className="mt-3 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmarEliminar(false)}
                            className="rounded border border-[#e1e3e5] bg-white px-3 py-1.5 text-[11px] font-medium text-[#6d7175] transition hover:bg-[#f6f6f7]"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => void onEliminar()}
                            className="rounded-md bg-[#d72c0d] px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#b8240b]"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAccionesAbiertas(false);
                            void onEstado('archivar');
                          }}
                          className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-[#f6f6f7]"
                        >
                          <span>
                            <span className="block text-xs font-medium text-[#202223]">Archivar</span>
                            <span className="block text-[11px] text-[#6d7175]">
                              Lo retira de la tienda sin borrar nada
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmarEliminar(true)}
                          className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-[#fdecea]"
                        >
                          <span>
                            <span className="block text-xs font-medium text-[#d72c0d]">Eliminar producto</span>
                            <span className="block text-[11px] text-[#6d7175]">
                              Borra el producto, sus variantes y su inventario
                            </span>
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Barra flotante sticky estilo Shopify: solo con cambios sin guardar */}
        {esEditar && cambiosSinGuardar() && (
          <div className="sticky top-2 z-30 mx-auto -my-2 w-fit">
            <div className="flex items-center gap-3 rounded-full bg-[#1a1a1a] px-4 py-2 shadow-lg ring-1 ring-black/10">
              <span className="text-xs font-medium text-white">Cambios no guardados</span>
              <button
                type="button"
                onClick={() => {
                  setTitulo(guardado.titulo);
                  setDescripcion(guardado.descripcion);
                }}
                disabled={guardandoDatos}
                className="cursor-pointer rounded-full bg-[#303030] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#3f3f3f] disabled:opacity-60"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={() => void persistirDatos()}
                disabled={guardandoDatos}
                className="cursor-pointer rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#1a1a1a] shadow-sm transition hover:bg-[#f1f2f3] disabled:opacity-60"
              >
                {guardandoDatos ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="m-0 flex flex-wrap items-center gap-2.5 text-[20px] font-bold tracking-tight text-[#202223]">
            {esEditar ? (
              <>
                <span className="max-w-[560px] truncate">{titulo || 'Producto'}</span>
                <span
                  className={
                    esActivo
                      ? 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#c3e3cc] bg-[#f0f7f2] px-2.5 py-1 text-xs font-semibold text-[#0d5926]'
                      : 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#e1e3e5] bg-gray-100 px-2.5 py-1 text-xs font-semibold text-[#6d7175]'
                  }
                >
                  <span
                    className={esActivo ? 'h-1.5 w-1.5 rounded-full bg-[#0d5926]' : 'h-1.5 w-1.5 rounded-full bg-[#6d7175]'}
                  />
                  {producto?.estado ?? '…'}
                </span>
              </>
            ) : (
              'Agregar producto'
            )}
          </h1>
          {!esEditar && (
            <button
              type="submit"
              form="form-producto"
              disabled={guardando}
              className="flex items-center gap-1.5 rounded-md bg-[#202123] px-4 py-1.5 text-xs font-semibold text-white shadow transition hover:bg-black disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              <span>{guardando ? 'Creando…' : 'Guardar'}</span>
            </button>
          )}
        </div>

        {/* ---------- Banners ---------- */}
        <div className="space-y-3">
          {msg && (
            <div className="flex items-start gap-3 rounded-xl border border-[#c3e3cc] bg-[#f0f7f2] p-4 text-sm text-[#202223]">
              <div className="mt-0.5 rounded-full bg-white p-1 text-[#0d5926] shadow-sm">
                <Check className="h-4 w-4" />
              </div>
              <p className="flex-1 font-medium">{msg}</p>
              <button
                type="button"
                onClick={() => setMsg(null)}
                aria-label="Cerrar aviso"
                className="p-1 text-[#6d7175] hover:text-[#202223]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-[#fadcd7] bg-[#fdecea] p-4 text-sm text-[#202223]">
              <div className="mt-0.5 rounded-full bg-white p-1 text-[#d72c0d] shadow-sm">
                <Info className="h-4 w-4" />
              </div>
              <p className="flex-1 font-medium">{error}</p>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Cerrar error"
                className="p-1 text-[#6d7175] hover:text-[#202223]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {esEditar && producto && sinCosto.length > 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-[#fadcd7] bg-[#fdecea] p-4 text-sm text-[#202223]">
              <div className="mt-0.5 rounded-full bg-white p-1 text-[#d72c0d] shadow-sm">
                <Info className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-[#d72c0d]">
                  {sinCosto.length === 1 ? 'Hay una variante sin costo asignado' : `Hay ${sinCosto.length} variantes sin costo asignado`}
                </p>
                <p className="mt-0.5 text-xs text-[#6d7175]">
                  {sinCosto.map((v) => v.sku || `#${v.id}`).join(', ')} no tienen costo registrado, por lo que el
                  margen unitario no se puede calcular.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ---------- Cuerpo: dos columnas (contenido + sidebar) ---------- */}
        {cargando ? (
          <p className="muted">Cargando…</p>
        ) : esEditar && !producto ? (
          <p className="muted">No encontrado.</p>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">

              {/* ===== Tarjeta 1: Información del producto ===== */}
              <section className={tarjeta}>
                <form id="form-producto" onSubmit={esEditar ? onGuardar : (e) => { e.preventDefault(); void crearAhora(); }}>
                  <label className="mb-1.5 block text-xs font-semibold text-[#202223]" htmlFor="prod-titulo">
                    Título
                  </label>
                  <input
                    id="prod-titulo"
                    required
                    maxLength={255}
                    value={titulo}
                    onChange={(e) => onTitulo(e.target.value)}
                    placeholder="Camiseta de manga corta"
                    className={inputClaro}
                  />

                  <label className="mb-1.5 mt-4 block text-xs font-semibold text-[#202223]" htmlFor="prod-slug">
                    Dirección en tu tienda
                  </label>
                  {esEditar ? (
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 font-mono text-xs text-[#6d7175]">
                        /productos/
                      </span>
                      <input
                        id="prod-slug"
                        value={producto?.slug ?? ''}
                        disabled
                        readOnly
                        title="La dirección no se puede cambiar después"
                        className="w-full cursor-not-allowed select-all rounded-lg border border-[#c9cccf] bg-[#f6f6f7] py-2 pl-24 pr-3 font-mono text-xs text-[#6d7175]"
                      />
                    </div>
                  ) : (
                    <input
                      id="prod-slug"
                      required
                      maxLength={100}
                      value={slug}
                      onChange={(e) => {
                        setSlugManual(true);
                        setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                      }}
                      placeholder="camiseta-de-manga-corta"
                      className={`${inputClaro} font-mono`}
                    />
                  )}
                  <p className="mb-4 mt-1 text-[11px] text-[#6d7175]">
                    {esEditar ? (
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-3 w-3" /> La dirección sale en la URL y no se puede cambiar después.
                      </span>
                    ) : (
                      'Sale en la URL y no se puede cambiar después.'
                    )}
                  </p>

                  <span className="mb-1.5 block text-xs font-semibold text-[#202223]">Descripción</span>
                  <div className="overflow-hidden rounded-lg border border-[#c9cccf] transition focus-within:border-[#303030]">
                    <div
                      role="toolbar"
                      aria-label="Editor de texto enriquecido"
                      className="flex flex-wrap items-center gap-1 border-b border-[#e1e3e5] bg-[#fafafa] px-2 py-1.5"
                    >
                      <span
                        className="flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium text-[#202223]"
                        title={`Párrafo (${PROXIMAMENTE.toLowerCase()})`}
                      >
                        Párrafo
                        <ChevronDown size={14} className="text-[#6d7175]" />
                      </span>
                      <span className="mx-0.5 h-4 w-px bg-[#e1e3e5]" />
                      {(['Negrita', 'Cursiva', 'Subrayado', 'Enlace', 'Imagen', 'Lista'] as const).map((t) => (
                        <span
                          key={t}
                          title={`${t} (${PROXIMAMENTE.toLowerCase()})`}
                          className="grid h-7 w-7 place-items-center rounded text-xs text-[#6d7175]"
                        >
                          {t === 'Negrita' ? <b>B</b> : t === 'Cursiva' ? <i>I</i> : t === 'Subrayado' ? <u>U</u> : t === 'Enlace' ? '🔗' : t === 'Imagen' ? '🖼' : '☰'}
                        </span>
                      ))}
                    </div>
                    <textarea
                      rows={4}
                      maxLength={2000}
                      value={descripcion}
                      onChange={(e) => setDescripcion(e.target.value)}
                      placeholder={esEditar
                        ? 'Describe las características, origen y presentación del producto…'
                        : 'Escribe aquí los detalles del producto…'}
                      className="w-full resize-y border-none p-3 text-xs leading-relaxed text-[#202223] outline-none"
                    />
                  </div>
                  {esEditar && (
                    <p className="mt-1 text-[11px] text-[#6d7175]">
                      Guardar guarda el borrador; la tienda ve lo publicado hasta pulsar Publicar cambios.
                    </p>
                  )}
                </form>
              </section>

              {/* ===== Tarjeta 2: Multimedia ===== */}
              <section className={tarjeta}>
                <div className="flex items-center gap-2 border-b border-[#e1e3e5] pb-3">
                  <h2 className="m-0 text-xs font-semibold text-[#202223]">Multimedia</h2>
                </div>

                {/* CREAR: mismo dropzone que editar; los archivos quedan en
                    cola (con vista previa) y se suben al pulsar Guardar. */}
                {!esEditar && (
                  <div className="space-y-4 pt-3">
                    {pendientes.length > 0 && (
                      <div className="flex flex-wrap items-start gap-4">
                        {pendientes.map((img, i) => (
                          <div
                            key={img.id}
                            className="flex w-[130px] flex-shrink-0 flex-col overflow-hidden rounded-lg border border-[#e1e3e5] bg-white shadow-sm"
                          >
                            <div
                              className={
                                i === 0
                                  ? 'group relative h-[120px] w-[130px] overflow-hidden border-b-2 border-[#0d5926] bg-gray-100'
                                  : 'group relative h-[120px] w-[130px] overflow-hidden border-b border-[#e1e3e5] bg-gray-100'
                              }
                            >
                              <img
                                src={img.urlPreview}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                              {i === 0 && (
                                <div className="absolute left-1.5 top-1.5">
                                  <span className="inline-flex items-center gap-1 rounded bg-[#0d5926] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                                    <Star className="h-2.5 w-2.5 fill-current" /> Portada
                                  </span>
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => onQuitarImagen(img.id)}
                                title="Quitar imagen"
                                className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-md border border-[#e1e3e5] bg-white/95 px-2 py-0.5 text-[11px] font-medium text-[#202223] shadow-sm transition-colors hover:border-[#d72c0d] hover:bg-[#d72c0d] hover:text-white"
                              >
                                <Trash2 className="h-3 w-3" /> Quitar
                              </button>
                            </div>
                            <div className="bg-[#fafafa] p-1.5">
                              <span className="block truncate text-[10px] text-[#6d7175]">
                                {img.archivo.name} · {img.tamano}
                              </span>
                            </div>
                          </div>
                        ))}
                        <div className="flex h-[178px] w-[130px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#e1e3e5] bg-[#fafafa] p-2 text-center text-[#6d7175]">
                          <ImageIcon className="mb-1 h-6 w-6 opacity-60" strokeWidth={1.5} />
                          <span className="text-[10px] leading-tight">Espacio disponible</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* EDITAR: dropzone real + galería con reordenar (portada implícita) */}
                {esEditar && (
                  <div className="space-y-4 pt-3">
                    <div className="flex items-center gap-2 rounded-lg border border-[#e1e3e5] bg-[#f6f6f7] px-3.5 py-2.5 text-xs text-[#6d7175]">
                      <Info className="h-4 w-4 flex-shrink-0 text-[#0d5926]" />
                      <span>
                        {producto?.estado === 'activo'
                          ? 'Las fotos salen al momento: con el producto Activo, cada subida se publica en la tienda al instante.'
                          : 'El producto está en Borrador: las fotos esperan aquí hasta que lo publiques.'}
                      </span>
                    </div>
                    {imagenes.length === 0 && (
                      <div className="flex items-center gap-2 rounded-lg border border-[#e1e3e5] bg-white px-3.5 py-2.5 text-xs text-[#6d7175]">
                        <ImageIcon className="h-4 w-4 flex-shrink-0 text-[#6d7175]" />
                        <span>
                          Este producto no tiene fotos propias. En la tienda se muestra un hueco
                          vacío hasta que subas la tuya (arrastra abajo).
                        </span>
                      </div>
                    )}
                    {imagenes.length > 0 && (
                      <div className="flex flex-wrap items-start gap-4">
                        {imagenes.map((img) => {
                          const duena = variantes.find((v) => v.id === img.varianteId);
                          return (
                            <div
                              key={img.id}
                              className={`flex w-[130px] flex-shrink-0 flex-col overflow-hidden rounded-lg border bg-white shadow-sm transition-opacity ${
                                soltarEnId === img.id && arrastrandoImgId != null && arrastrandoImgId !== img.id
                                  ? 'border-2 border-[#0d5926] opacity-80'
                                  : 'border-[#e1e3e5]'
                              } ${arrastrandoImgId === img.id ? 'opacity-50' : ''}`}
                              draggable={!reordenando}
                              onDragStart={() => setArrastrandoImgId(img.id)}
                              onDragEnd={() => {
                                setArrastrandoImgId(null);
                                setSoltarEnId(null);
                              }}
                              onDragOver={(e) => {
                                if (arrastrandoImgId != null && arrastrandoImgId !== img.id) e.preventDefault();
                              }}
                              onDragEnter={() => {
                                if (arrastrandoImgId != null && arrastrandoImgId !== img.id) setSoltarEnId(img.id);
                              }}
                              onDragLeave={() => setSoltarEnId((s) => (s === img.id ? null : s))}
                              onDrop={(e) => {
                                e.preventDefault();
                                void onSoltarImagen(img);
                              }}
                            >
                              <div
                                className={
                                  img.id === portadaId
                                    ? 'group relative h-[120px] w-[130px] overflow-hidden border-b-2 border-[#0d5926] bg-gray-100'
                                    : 'group relative h-[120px] w-[130px] overflow-hidden border-b border-[#e1e3e5] bg-gray-100'
                                }
                              >
                                <img
                                  src={img.url}
                                  alt={img.textoAlt ?? titulo}
                                  loading="lazy"
                                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                />
                                {img.id === portadaId && (
                                  <div className="absolute left-1.5 top-1.5">
                                    <span className="inline-flex items-center gap-1 rounded bg-[#0d5926] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                                      <Star className="h-2.5 w-2.5 fill-current" /> Portada
                                    </span>
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onQuitarImagen(img.id)}
                                  title="Quitar imagen"
                                  className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-md border border-[#e1e3e5] bg-white/95 px-2 py-0.5 text-[11px] font-medium text-[#202223] shadow-sm transition-colors hover:border-[#d72c0d] hover:bg-[#d72c0d] hover:text-white"
                                >
                                  <Trash2 className="h-3 w-3" /> Quitar
                                </button>
                              </div>
                              <div className="space-y-1 bg-[#fafafa] p-1.5">
                                <div className="flex items-center justify-between px-0.5 text-[10px] text-[#6d7175]">
                                  <span className="font-medium">Variante:</span>
                                  {duena ? (
                                    <span className="rounded border border-[#c3e3cc] bg-[#f0f7f2] px-1.5 py-px font-mono text-[9px] font-semibold text-[#0d5926]">
                                      {duena.sku || `#${duena.id}`}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-[#6d7175]/70">General</span>
                                  )}
                                </div>
                                <select
                                  value={img.varianteId ?? ''}
                                  disabled={asignandoId === img.id || variantes.length === 0}
                                  onChange={(e) => onAsignarImagen(img, e.target.value === '' ? null : Number(e.target.value))}
                                  title="Foto propia de una variante, o general para todas"
                                  className="w-full rounded border border-[#e1e3e5] bg-white px-1.5 py-1 text-[11px] font-medium text-[#202223] disabled:opacity-60"
                                >
                                  <option value="">Todas</option>
                                  {variantes.map((v) => (
                                    <option key={v.id} value={v.id}>
                                      {v.sku || `#${v.id}`}
                                    </option>
                                  ))}
                                </select>
                                {img.id === portadaId ? (
                                  <span
                                    title="Arrástrala para cambiar el orden (la primera es la portada)"
                                    className="flex items-center justify-center gap-1 rounded border border-[#c3e3cc] bg-[#f0f7f2] px-2 py-1 text-[11px] font-medium text-[#0d5926]"
                                  >
                                    <Star className="h-3 w-3 fill-current" /> Portada
                                  </span>
                                ) : (
                                  <span
                                    title="Arrástrala a la primera posición para hacerla portada"
                                    className="flex items-center justify-center gap-1 rounded border border-[#e1e3e5] bg-white px-2 py-1 text-[11px] font-medium text-[#6d7175]"
                                  >
                                    <Pencil className="h-2.5 w-2.5" /> Arrastra para ordenar
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        <div className="flex h-[178px] w-[130px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#e1e3e5] bg-[#fafafa] p-2 text-center text-[#6d7175]">
                          <ImageIcon className="mb-1 h-6 w-6 opacity-60" strokeWidth={1.5} />
                          <span className="text-[10px] leading-tight">Espacio disponible</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                    {/* Zona de subida + progreso/errores (compartida, ambos modos) */}
                    <div className="space-y-3 pt-1">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => inputArchivo.current?.click()}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputArchivo.current?.click(); }}
                        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
                        onDragLeave={() => setArrastrando(false)}
                        onDrop={(e) => { e.preventDefault(); setArrastrando(false); manejarArchivos(e.dataTransfer.files); }}
                        className={
                          arrastrando
                            ? 'flex cursor-pointer flex-col items-center justify-center space-y-2 rounded-xl border-2 border-dashed border-[#0d5926] bg-[#f0f7f2] p-6 text-center transition-colors'
                            : 'flex cursor-pointer flex-col items-center justify-center space-y-2 rounded-xl border-2 border-dashed border-[#e1e3e5] bg-[#fafafa] p-6 text-center transition-colors hover:border-[#0d5926]'
                        }
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e1e3e5] bg-white text-[#6d7175] shadow-sm">
                          <Upload className="h-5 w-5" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold text-[#202223]">
                            {arrastrando
                              ? 'Suelta los archivos para subirlos'
                              : (<>Arrastra tus fotos aquí o <span className="text-[#0d5926] hover:underline">haz clic para seleccionar</span></>)}
                          </p>
                          <p className="text-[11px] text-[#6d7175]">
                            JPEG, PNG o WebP · máximo 2 MB por foto{!esEditar ? ' · se suben al pulsar Guardar' : ''}
                          </p>
                        </div>
                        <input
                          ref={inputArchivo}
                          type="file"
                          className="hidden"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          onChange={(e) => { manejarArchivos(e.target.files ?? []); e.target.value = ''; }}
                        />
                      </div>

                      {/* Subidas en curso y errores */}
                      {subidas.map((s) => (
                        s.error ? (
                          <div key={s.id} className="flex items-start gap-3 rounded-lg border border-[#fadcd7] bg-[#fdecea] p-3.5 text-xs text-[#202223]">
                            <div className="mt-0.5 flex-shrink-0 rounded-full bg-white p-1 text-[#d72c0d] shadow-sm">
                              <Info className="h-4 w-4" />
                            </div>
                            <div className="flex-1">
                              <p className="font-semibold text-[#d72c0d]">No se pudo subir</p>
                              <p className="mt-0.5 text-[11px] text-[#6d7175]">
                                <span className="font-mono font-medium text-[#202223]">{s.nombre}</span>
                                {' '}({s.tamano}): {s.error}.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSubidas((prev) => prev.filter((x) => x.id !== s.id))}
                              aria-label="Descartar aviso"
                              className="flex-shrink-0 p-1 text-[#6d7175] transition-colors hover:text-[#d72c0d]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div key={s.id} className="space-y-2 rounded-lg border border-[#e1e3e5] bg-white p-3.5 shadow-sm">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2">
                                <div className="rounded border border-[#e1e3e5] bg-[#f6f6f7] p-1.5 text-[#0d5926]">
                                  <ImageIcon className="h-4 w-4" />
                                </div>
                                <div>
                                  <span className="font-medium text-[#202223]">{s.nombre}</span>
                                  <span className="ml-1.5 text-[11px] text-[#6d7175]">· {s.tamano}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[#0d5926]">{s.progreso}%</span>
                                <button
                                  type="button"
                                  onClick={() => cancelarSubida(s.id)}
                                  title="Cancelar subida"
                                  className="p-1 text-[#6d7175] transition-colors hover:text-[#d72c0d]"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full border border-[#e1e3e5]/60 bg-[#f6f6f7]">
                              <div className="h-full rounded-full bg-[#0d5926]" style={{ width: `${s.progreso}%` }} />
                            </div>
                          </div>
                        )
                      ))}
                    </div>
              </section>

              {/* ===== Tarjeta 3: Categoría (mock, igual en ambos modos) ===== */}
              <section className={tarjeta}>
                <label className="mb-1.5 block text-xs font-semibold text-[#202223]">
                  Categoría
                </label>
                <div className="relative">
                  <select
                    disabled
                    title={PROXIMAMENTE}
                    className="w-full cursor-not-allowed appearance-none rounded-lg border border-[#c9cccf] bg-[#f6f6f7] py-2 pl-3 pr-8 text-xs text-[#8c9196]"
                  >
                    <option>Elige una categoría de producto</option>
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500" />
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#6d7175]">
                  Determina las tasas de impuestos y agrega metacampos para mejorar la búsqueda, los filtros y las ventas multicanal. <PillProximo />
                </p>
              </section>

              {/* ===== Tarjeta 4: Precio (crear) / Variantes (editar) ===== */}
              {!esEditar ? (
                <section className={tarjeta}>
                  <h2 className="m-0 mb-2 text-xs font-semibold text-[#202223]">Precio</h2>
                  <div className="relative mb-3">
                    <input
                      required
                      form="form-producto"
                      inputMode="decimal"
                      value={precio}
                      onChange={(e) => setPrecio(numeroSeguro(e.target.value))}
                      placeholder="0,00"
                      className={`${inputClaro} pr-12 font-medium`}
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs text-[#6d7175]">
                      PEN
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {(['Precio de comparación', 'Precio unitario'] as const).map((t) => (
                      <span
                        key={t}
                        title={`${t} (${PROXIMAMENTE.toLowerCase()})`}
                        className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-[#d2d5d8] bg-white px-2.5 py-1 text-xs font-medium text-[#6d7175]"
                      >
                        {t} <PillProximo />
                      </span>
                    ))}
                    <span
                      title={`Cobrar impuesto (${PROXIMAMENTE.toLowerCase()})`}
                      className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-[#d2d5d8] bg-white px-2.5 py-1 text-xs font-medium text-[#6d7175]"
                    >
                      Cobrar impuesto <span className="rounded bg-gray-100 px-1 text-[11px]">Sí</span> <PillProximo />
                    </span>
                    <span
                      title={`Costo por artículo (${PROXIMAMENTE.toLowerCase()})`}
                      className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-[#d2d5d8] bg-white px-2.5 py-1 text-xs font-medium text-[#6d7175]"
                    >
                      Costo por artículo <PillProximo />
                    </span>
                  </div>
                  <label className="mb-1.5 mt-4 block text-xs font-semibold text-[#202223]" htmlFor="sku-nuevo">
                    Nombre de la variante
                  </label>
                  <input
                    form="form-producto"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Ej. Talla 38 — vacío se genera solo (ZAP-1)"
                    maxLength={60}
                    className={`${inputClaro} font-mono`}
                  />
                </section>
              ) : (
                <section className={tarjeta}>
                  <div className="flex items-center justify-between gap-3 border-b border-[#e1e3e5] pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="m-0 text-base font-semibold text-[#202223]">Variantes de producto</h2>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6d7175]">
                        Nombres, precios, costos y disponibilidad de cada versión.
                      </p>
                    </div>
                    <span className="whitespace-nowrap rounded-md border border-[#e1e3e5] bg-[#f6f6f7] px-2.5 py-1 text-xs font-medium text-[#6d7175]">
                      {variantes.length} {variantes.length === 1 ? 'variante' : 'variantes'}
                    </span>
                  </div>

                  {variantes.length > 0 && (
                    <div className="mt-4 overflow-x-auto rounded-lg border border-[#e1e3e5]">
                      <table className="w-full border-collapse bg-white text-left text-xs text-[#202223]">
                        <thead>
                          <tr className="border-b border-[#e1e3e5] bg-[#f6f6f7] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                            <th className="px-4 py-3">Nombre</th>
                            <th className="px-4 py-3 text-right">Precio S/</th>
                            <th className="px-4 py-3 text-right">Disponible</th>
                            <th className="px-4 py-3 text-right">Costo S/</th>
                            <th className="px-4 py-3 text-right">Margen / u</th>
                            <th className="px-4 py-3 text-center">Estado</th>
                            <th className="px-4 py-3 text-right">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e1e3e5]">
                          {variantes.map((v) => {
                            const margen = margenDe(v);
                            return (
                              <Fragment key={v.id}>
                                <tr className="transition-colors hover:bg-gray-50/75">
                                  <td className="px-4 py-3.5 font-mono font-medium text-[#202223]">
                                    {v.sku || `#${v.id}`}
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <input
                                      value={precioInline?.id === v.id ? precioInline.valor : String(v.precio)}
                                      onChange={(e) => setPrecioInline({ id: v.id, valor: numeroSeguro(e.target.value) })}
                                      onFocus={() => setPrecioInline({ id: v.id, valor: String(v.precio) })}
                                      onBlur={() => void guardarPrecioInline(v)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          (e.target as HTMLInputElement).blur();
                                        }
                                      }}
                                      disabled={precioGuardando === v.id}
                                      inputMode="decimal"
                                      aria-label={`Precio de ${v.sku || `#${v.id}`}`}
                                      className="w-24 rounded-lg border border-[#e1e3e5] bg-white px-2.5 py-1.5 text-right text-xs font-medium text-[#202223] outline-none focus:border-[#0d5926] disabled:opacity-60"
                                    />
                                    {precioGuardando === v.id && (
                                      <span className="ml-1 text-[10px] text-[#6d7175]">guardando…</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3.5 text-right font-medium">
                                    {vendibleEn(v)}
                                  </td>
                                  <td className="px-4 py-3.5 text-right text-[#6d7175]">
                                    {v.costo != null ? (
                                      <>S/ {Number(v.costo).toFixed(2)}</>
                                    ) : (
                                      <span className="italic">sin costo</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3.5 text-right">
                                    {margen != null ? (
                                      <span className="font-semibold text-[#0d5926]">
                                        {margen >= 0 ? '+' : '−'}S/ {Math.abs(margen).toFixed(2)}
                                        <span className="text-[10px] font-normal text-[#6d7175]">/u</span>
                                      </span>
                                    ) : (
                                      <span className="italic text-[#6d7175]">por definir</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3.5 text-center">
                                    <span className="inline-flex flex-col items-center gap-1">
                                      {v.activo ? (
                                        <span className="inline-flex items-center rounded-full border border-[#c3e3cc] bg-[#f0f7f2] px-2 py-0.5 text-[11px] font-medium text-[#0d5926]">
                                          Activa
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center rounded-full border border-[#e1e3e5] bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-[#6d7175]">
                                          Inactiva
                                        </span>
                                      )}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3.5 text-right">
                                    <button
                                      type="button"
                                      onClick={() => (editandoId === v.id ? setEditandoId(null) : empezarEdicion(v))}
                                      className="inline-flex items-center gap-1 rounded-md border border-[#e1e3e5] bg-white px-2.5 py-1 text-xs font-medium text-[#202223] shadow-sm transition-colors hover:bg-gray-50 hover:text-[#0d5926]"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                      <span>Editar</span>
                                    </button>
                                  </td>
                                </tr>
                                {editandoId === v.id && (
                                  <tr className="border-y-2 border-[#0d5926]/30 bg-[#fafafa]">
                                    <td colSpan={7} className="p-4">
                                      <form
                                        onSubmit={(e) => void onEditarVariante(e, v)}
                                        className="space-y-4 rounded-lg border border-[#e1e3e5] bg-white p-4 shadow-inner"
                                      >
                                        <div className="flex items-center justify-between gap-2 border-b border-[#e1e3e5] pb-2">
                                          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#202223]">
                                            Edición inline de variante:{' '}
                                            <span className="font-mono text-[#0d5926]">{v.sku || `#${v.id}`}</span>
                                          </span>
                                          <span className="text-[11px] text-[#6d7175]">
                                            Presiona Guardar para aplicar cambios
                                          </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3 text-xs md:grid-cols-4">
                                          <div>
                                            <label className="mb-1 block font-medium text-[#6d7175]">Nombre</label>
                                            <input
                                              value={editSku}
                                              onChange={(e) => setEditSku(e.target.value)}
                                              className="w-full rounded border border-[#e1e3e5] px-2.5 py-1.5 font-mono text-xs"
                                            />
                                          </div>
                                          <div>
                                            <label className="mb-1 block font-medium text-[#6d7175]">Precio (S/)</label>
                                            <input
                                              required
                                              inputMode="decimal"
                                              value={editPrecio}
                                              onChange={(e) => setEditPrecio(e.target.value)}
                                              className="w-full rounded border border-[#e1e3e5] px-2.5 py-1.5 text-xs font-medium"
                                            />
                                          </div>
                                          <div>
                                            <label className="mb-1 block font-medium text-[#6d7175]">Costo (S/)</label>
                                            <input
                                              inputMode="decimal"
                                              value={editCosto}
                                              onChange={(e) => setEditCosto(e.target.value)}
                                              placeholder="Vacío = por definir"
                                              className="w-full rounded border border-[#e1e3e5] px-2.5 py-1.5 text-xs"
                                            />
                                          </div>
                                          <div>
                                            <label className="mb-1 block font-medium text-[#6d7175]">Estado</label>
                                            <select
                                              value={editActiva ? 'activa' : 'inactiva'}
                                              onChange={(e) => setEditActiva(e.target.value === 'activa')}
                                              className="w-full rounded border border-[#e1e3e5] bg-white px-2.5 py-1.5 text-xs"
                                            >
                                              <option value="activa">Activa</option>
                                              <option value="inactiva">Inactiva</option>
                                            </select>
                                          </div>
                                        </div>
                                        <div className="flex items-center justify-end gap-2 pt-2">
                                          <button
                                            type="button"
                                            onClick={() => setEditandoId(null)}
                                            className="rounded border border-[#e1e3e5] bg-white px-3 py-1.5 text-xs font-medium text-[#6d7175] transition-colors hover:bg-gray-50 hover:text-[#202223]"
                                          >
                                            Cancelar
                                          </button>
                                          <button
                                            type="submit"
                                            disabled={guardandoEdicion}
                                            className="rounded bg-[#0d5926] px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-[#0a461e] disabled:opacity-60"
                                          >
                                            Guardar cambios
                                          </button>
                                        </div>
                                      </form>
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pie de inventario (estilo Shopify) + selector de sucursal */}
                  {sucursales.length > 0 && variantes.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                      <p className="m-0 text-[11px] text-[#6d7175]">
                        {(() => {
                          const total = variantes.reduce((a, v) => a + vendibleEn(v), 0);
                          const nombre = sucursalTabla == null
                            ? 'todas las sucursales'
                            : (sucursales.find((u) => u.id === sucursalTabla)?.nombre ?? '');
                          return total === 0
                            ? `No hay existencias del inventario en ${nombre}`
                            : `Inventario total en ${nombre}: ${total} disponibles`;
                        })()}
                      </p>
                      <span className="flex items-center gap-1.5 text-[11px] text-[#6d7175]">
                        Disponible en
                        <span className="relative">
                          <select
                            value={sucursalTabla ?? ''}
                            onChange={(e) => setSucursalTabla(e.target.value === '' ? null : Number(e.target.value))}
                            aria-label="Filtrar disponible por sucursal"
                            className="cursor-pointer appearance-none rounded-full border border-[#d2d5d8] bg-white py-1 pl-3 pr-7 text-[11px] font-medium text-[#202223] shadow-sm outline-none hover:bg-[#f6f6f7]"
                          >
                            <option value="">Todas</option>
                            {sucursales.map((u) => (
                              <option key={u.id} value={u.id}>{u.nombre}</option>
                            ))}
                          </select>
                          <ChevronDown size={12} className="pointer-events-none absolute inset-y-0 right-2 my-auto text-[#6d7175]" />
                        </span>
                      </span>
                    </div>
                  )}

                  {/* Agregar variante */}
                  <div className="pt-4">
                    <div className="space-y-3 rounded-lg border border-dashed border-[#e1e3e5] bg-[#fafafa] p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#202223]">
                        <Plus className="h-4 w-4 text-[#0d5926]" />
                        <span>Agregar nueva variante</span>
                      </div>
                      <form
                        onSubmit={onAgregarVariante}
                        className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
                      >
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-[#6d7175]">
                            Nombre <span className="font-normal">(opcional: vacío se genera solo, ej. Talla 38 → ZAP-1)</span>
                          </label>
                          <input
                            placeholder="ZAP-38"
                            value={sku}
                            onChange={(e) => setSku(e.target.value)}
                            className="w-full rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 font-mono text-xs text-[#202223]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-[#6d7175]">
                            Precio S/ <span className="text-[#d72c0d]">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-xs text-[#6d7175]">
                              S/
                            </span>
                            <input
                              required
                              inputMode="decimal"
                              placeholder="0.00"
                              value={precio}
                              onChange={(e) => setPrecio(e.target.value)}
                              className="w-full rounded-lg border border-[#e1e3e5] bg-white py-1.5 pl-8 pr-3 text-xs text-[#202223]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-medium text-[#6d7175]">
                            Costo S/ <span className="font-normal">(Opcional)</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-xs text-[#6d7175]">
                              S/
                            </span>
                            <input
                              inputMode="decimal"
                              placeholder="0.00"
                              value={costo}
                              onChange={(e) => setCosto(e.target.value)}
                              title="Costo para el margen del Nivel 2; vacío = por definir"
                              className="w-full rounded-lg border border-[#e1e3e5] bg-white py-1.5 pl-8 pr-3 text-xs text-[#202223]"
                            />
                          </div>
                        </div>
                        <div>
                          <button
                            type="submit"
                            className="flex h-[32px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0d5926] px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-[#0a461e]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Agregar variante</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </section>
              )}

              {/* ===== Tarjeta 5: Inventario ===== */}
              <section className={tarjeta}>
                {!esEditar ? (
                  <>
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="m-0 text-xs font-semibold text-[#202223]">Inventario</h2>
                      <span className="flex items-center gap-2">
                        <span className="text-xs text-[#6d7175]">Inventario con seguimiento</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={conSeguimiento}
                          onClick={() => setConSeguimiento((v) => !v)}
                          className="flex h-5 w-9 items-center rounded-full bg-[#303030] p-0.5 transition-colors"
                        >
                          <span
                            className={`h-4 w-4 rounded-full bg-white shadow-md transition ${conSeguimiento ? 'translate-x-4' : ''}`}
                          />
                        </button>
                      </span>
                    </div>

                    {sucursales.length === 0 ? (
                      <div className="rounded-lg border border-[#e1e3e5] bg-[#fafafa] p-3 text-center">
                        <p className="m-0 text-xs text-[#6d7175]">
                          No tienes sucursales todavía. Crea una para registrar el stock inicial.
                        </p>
                        <Link
                          to="/tienda/configuracion/sucursales"
                          className="mt-2 inline-block text-xs font-semibold text-[#2c6ecb] hover:underline"
                        >
                          Ir a Sucursales
                        </Link>
                      </div>
                    ) : (
                      <div className="mb-3 overflow-hidden rounded-lg border border-[#e1e3e5]">
                        <div className="flex items-center justify-between border-b border-[#e1e3e5] bg-[#fafafa] px-3 py-2 text-xs font-medium text-[#6d7175]">
                          <span>Sucursal</span>
                          <span>Cantidad</span>
                        </div>
                        {(mostrarTodasSucursales ? sucursales : sucursales.slice(0, 1)).map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between bg-white px-3 py-2"
                          >
                            <span className="text-xs font-medium text-[#202223]">{s.nombre}</span>
                            <span className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setCantidad(s.id, -1)}
                                disabled={!conSeguimiento}
                                className="grid h-6 w-6 place-items-center rounded border border-[#d1d1d1] text-[#303030] hover:bg-[#f6f6f7] disabled:opacity-40"
                                aria-label={`Restar en ${s.nombre}`}
                              >
                                −
                              </button>
                              <input
                                value={conSeguimiento ? (cantidades[s.id] ?? '0') : '0'}
                                onChange={(e) =>
                                  setCantidades((c) => ({ ...c, [s.id]: e.target.value.replace(/[^0-9]/g, '') }))
                                }
                                disabled={!conSeguimiento}
                                inputMode="numeric"
                                aria-label={`Cantidad en ${s.nombre}`}
                                className="w-14 rounded border border-[#d1d1d1] px-1.5 py-1 text-center text-xs font-bold text-[#202223] outline-none disabled:bg-[#fafafa] disabled:text-[#9aa0a6]"
                              />
                              <button
                                type="button"
                                onClick={() => setCantidad(s.id, 1)}
                                disabled={!conSeguimiento}
                                className="grid h-6 w-6 place-items-center rounded border border-[#d1d1d1] text-[#303030] hover:bg-[#f6f6f7] disabled:opacity-40"
                                aria-label={`Sumar en ${s.nombre}`}
                              >
                                +
                              </button>
                            </span>
                          </div>
                        ))}
                        {sucursales.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setMostrarTodasSucursales((v) => !v)}
                            className="flex w-full cursor-pointer items-center justify-center gap-1 border-t border-[#e1e3e5] bg-[#fafafa] px-3 py-1.5 text-xs font-medium text-[#2c6ecb] transition-colors hover:bg-[#f6f6f7]"
                          >
                            <ChevronDown
                              size={13}
                              className={`transition-transform ${mostrarTodasSucursales ? 'rotate-180' : ''}`}
                            />
                            {mostrarTodasSucursales
                              ? 'Mostrar solo la primera sucursal'
                              : `Mostrar las otras ${sucursales.length - 1} ${sucursales.length - 1 === 1 ? 'sucursal' : 'sucursales'}`}
                          </button>
                        )}
                      </div>
                    )}
                    <p className="m-0 text-[11px] leading-relaxed text-[#6d7175]">
                      {conSeguimiento
                        ? 'Con cantidad 0 en todas las sucursales el producto nace agotado; el stock se ajusta luego en Productos → Inventario.'
                        : 'Sin seguimiento: la variante se vende sin límite de stock.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span
                        title={`SKU de variante (${PROXIMAMENTE.toLowerCase()})`}
                        className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-[#d2d5d8] bg-white px-2.5 py-1 text-xs font-medium text-[#6d7175]"
                      >
                        SKU <PillProximo />
                      </span>
                      <span
                        title={`Códigos de barras (${PROXIMAMENTE.toLowerCase()})`}
                        className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-[#d2d5d8] bg-white px-2.5 py-1 text-xs font-medium text-[#6d7175]"
                      >
                        Códigos de barras <PillProximo />
                      </span>
                      <span
                        title="Controlado por el toggle 'Inventario con seguimiento'"
                        className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-[#d2d5d8] bg-white px-2.5 py-1 text-xs font-medium text-[#6d7175]"
                      >
                        Vender sin existencias
                        <span className="rounded bg-gray-100 px-1 text-[11px]">
                          {conSeguimiento ? 'Desactivado' : 'Incluido'}
                        </span>
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3 border-b border-[#e1e3e5] pb-3">
                      <h2 className="m-0 text-xs font-semibold text-[#202223]">Inventario</h2>
                      <span className="flex items-center gap-2">
                        <span className="text-xs text-[#6d7175]">Inventario con seguimiento</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={conSeguimientoEdicion}
                          onClick={async () => {
                            const nuevo = !conSeguimientoEdicion;
                            setConSeguimientoEdicion(nuevo);
                            for (const v of variantes) {
                              try {
                                await actualizarControlaStock(accessToken as string, v.id, nuevo);
                              } catch {
                                /* conserva el resto */
                              }
                            }
                          }}
                          className="flex h-5 w-9 items-center rounded-full bg-[#303030] p-0.5 transition-colors"
                        >
                          <span
                            className={`h-4 w-4 rounded-full bg-white shadow-md transition ${conSeguimientoEdicion ? 'translate-x-4' : ''}`}
                          />
                        </button>
                      </span>
                    </div>
                    {variantes.length === 0 || sucursales.length === 0 ? (
                      <p className="m-0 pt-3 text-xs text-[#6d7175]">
                        {variantes.length === 0
                          ? 'Agrega una variante para registrar inventario.'
                          : 'Aún no tienes sucursales. Crea la primera en Configuración → Sucursales.'}
                      </p>
                    ) : (
                      <div className="mt-3 overflow-x-auto rounded-lg border border-[#e1e3e5]">
                        <table className="w-full border-collapse bg-white text-left text-xs text-[#202223]">
                          <thead>
                            <tr className="border-b border-[#e1e3e5] bg-[#f6f6f7] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                              <th className="px-4 py-2.5">Variante</th>
                              <th className="px-4 py-2.5">Sucursal</th>
                              <th className="px-4 py-2.5 text-right">Comprometido</th>
                              <th className="px-4 py-2.5 text-right">Disponible</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e1e3e5]">
                            {variantes.flatMap((v) =>
                              sucursales.map((u) => {
                                const n = niveles.find((x) => x.varianteId === v.id && x.ubicacionId === u.id);
                                return (
                                  <tr key={v.id + ':' + u.id} className="hover:bg-gray-50/75">
                                    <td className="px-4 py-2 font-mono font-medium text-[#202223]">{v.sku || `#${v.id}`}</td>
                                    <td className="px-4 py-2 text-[#6d7175]">{u.nombre}</td>
                                    <td className="px-4 py-2 text-right text-[#6d7175]">{n?.reservado ?? 0}</td>
                                    <td className="px-4 py-2 text-right font-medium">{(n?.disponible ?? 0) - (n?.reservado ?? 0)}</td>
                                  </tr>
                                );
                              }),
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <p className="m-0 mt-2 text-[11px] text-[#6d7175]">
                      Disponible = existencias − comprometido (lo que la tienda puede vender). El stock inicial se registra al crear el producto o desde Productos → Inventario.
                    </p>
                    <div className="flex justify-end pt-2">
                      <Link
                        to="/tienda/inventario"
                        className="inline-flex items-center gap-1 rounded-md border border-[#e1e3e5] bg-white px-2.5 py-1 text-xs font-medium text-[#202223] shadow-sm transition hover:bg-[#f6f6f7] hover:text-[#0d5926]"
                      >
                        <Pencil size={12} /> Ajustar en Inventario
                      </Link>
                    </div>
                  </>
                )}
              </section>

              {/* ===== Tarjeta 6: Envío (mock, igual en ambos modos) ===== */}
              <section className={tarjeta}>
                <div className="flex items-center justify-between">
                  <h2 className="m-0 text-xs font-semibold text-[#202223]">Envío</h2>
                  <PillProximo />
                </div>
                <p className="m-0 mt-2 text-xs text-[#6d7175]">
                  Producto físico, paquete, dimensiones, peso y país de origen para calcular envíos reales.
                </p>
              </section>

              {/* ===== Tarjeta 7: Metacampos (mock, igual en ambos modos) ===== */}
              <section className={tarjeta}>
                <div className="flex items-center justify-between">
                  <h2 className="m-0 text-xs font-semibold text-[#202223]">Metacampos del producto</h2>
                  <PillProximo />
                </div>
                <p className="m-0 mt-2 text-xs text-[#6d7175]">No hay metacampos fijados.</p>
              </section>

              {/* ===== Tarjeta 8: SEO (mock, igual en ambos modos) ===== */}
              <section className={tarjeta}>
                <h2 className="m-0 text-xs font-semibold text-[#202223]">Publicación en motores de búsqueda</h2>
                <p className="m-0 mt-2 text-xs text-[#6d7175]">
                  Agrega un título y una descripción para ver cómo podría aparecer este producto en una publicación de motor de búsqueda. <PillProximo />
                </p>
              </section>
            </div>

            {/* ===== Sidebar derecho: estado, publicación, organización ===== */}
            <aside className="space-y-4 lg:col-span-4">
              <section className={tarjeta}>
                <h2 className="m-0 mb-3 text-xs font-semibold text-[#202223]">Estado</h2>
                {esEditar ? (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setEstadoAbierto((v) => !v)}
                      aria-expanded={estadoAbierto}
                      className="flex w-full items-center justify-between rounded-lg border border-[#c9cccf] bg-white px-3 py-2 text-xs font-medium text-[#202223] transition hover:border-[#8c9196]"
                    >
                      <span className="flex items-center gap-1.5">
                        <Check size={13} className="text-[#0d5926]" />
                        {esActivo ? 'Activo' : 'Borrador'}
                      </span>
                      <ChevronDown size={14} className={`text-[#6d7175] transition-transform ${estadoAbierto ? 'rotate-180' : ''}`} />
                    </button>
                    {estadoAbierto && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setEstadoAbierto(false)} />
                        <div className="absolute inset-x-0 z-20 mt-1 rounded-xl border border-[#e1e3e5] bg-white p-1.5 shadow-lg">
                          <button
                            type="button"
                            onClick={() => {
                              setEstadoAbierto(false);
                              if (!esActivo) void onEstado('publicar');
                            }}
                            className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-[#f6f6f7] ${esActivo ? 'bg-[#f6f6f7]' : ''}`}
                          >
                            <Check size={13} className={`mt-0.5 shrink-0 ${esActivo ? 'text-[#0d5926]' : 'opacity-0'}`} />
                            <span>
                              <span className="block text-xs font-semibold text-[#202223]">Activo</span>
                              <span className="block text-[11px] text-[#6d7175]">
                                Disponible para la venta en los canales de ventas
                              </span>
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEstadoAbierto(false);
                              if (esActivo) void onEstado('despublicar');
                            }}
                            className={`mt-0.5 flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-[#f6f6f7] ${!esActivo ? 'bg-[#f6f6f7]' : ''}`}
                          >
                            <Check size={13} className={`mt-0.5 shrink-0 ${!esActivo ? 'text-[#0d5926]' : 'opacity-0'}`} />
                            <span>
                              <span className="block text-xs font-semibold text-[#202223]">Borrador</span>
                              <span className="block text-[11px] text-[#6d7175]">
                                No es visible en los canales de ventas
                              </span>
                            </span>
                          </button>
                        </div>
                      </>
                    )}
                    <p className="m-0 mt-2 text-[11px] text-[#6d7175]">
                      Publicar o despublicar arrastra todos los cambios pendientes (datos, variantes y galería).
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <select
                        value={activo ? 'activo' : 'borrador'}
                        onChange={(e) => setActivo(e.target.value === 'activo')}
                        className={`${inputClaro} cursor-pointer appearance-none pr-8`}
                      >
                        <option value="activo">Activo</option>
                        <option value="borrador">Borrador</option>
                      </select>
                      <ChevronDown size={16} className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500" />
                    </div>
                    <p className="m-0 mt-2 text-[11px] text-[#6d7175]">
                      Activo se publica en la tienda al guardar; Borrador queda solo para ti.
                    </p>
                  </>
                )}
              </section>

              <section className={tarjeta}>
                <h2 className="m-0 mb-3 text-xs font-semibold text-[#202223]">Publicación</h2>
                <p className="m-0 text-xs text-[#202223]">Todos los canales</p>
                {esEditar && producto && slugTienda && esActivo && (
                  <a
                    href={`/t/${slugTienda}/producto/${producto.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0d5926] hover:underline"
                  >
                    Ver en tienda <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </section>

              <section className={tarjeta}>
                <h2 className="m-0 mb-3 text-xs font-semibold text-[#202223]">Organización del producto</h2>
                <div className="space-y-3 text-xs">
                  {[
                    ['Tipo', 'Ninguna'],
                    ['Proveedor', 'Ninguno'],
                    ['Colecciones', 'Agregar colecciones'],
                    ['Etiquetas', 'Agregar etiquetas'],
                    ['Plantilla de tema', 'Producto predeterminado'],
                  ].map(([etiqueta, valor]) => (
                    <div key={etiqueta}>
                      <span className="mb-1 block text-[11px] font-medium text-[#6d7175]">{etiqueta}</span>
                      <span
                        title={PROXIMAMENTE}
                        className="flex w-full cursor-not-allowed items-center justify-between rounded-lg border border-[#c9cccf] bg-[#f6f6f7] px-3 py-2 text-[#8c9196]"
                      >
                        <span>{valor}</span>
                        <ChevronDown size={14} />
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
