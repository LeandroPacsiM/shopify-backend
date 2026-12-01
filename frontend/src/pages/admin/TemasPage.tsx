import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  Eye,
  EyeOff,
  FileText,
  GripVertical,
  Image as ImageIcon,
  ImagePlus,
  LayoutList,
  Lock,
  Monitor,
  Palette,
  RotateCcw,
  Smartphone,
  Store,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import {
  guardarTema,
  listarColecciones,
  obtenerTema,
  quitarImagenTema,
  subirImagenTema,
} from '../../vitrina/gummi/api';
import { actualizarTienda, obtenerTienda } from '../../features/tienda/api';
import { misTiendas } from '../../features/auth/api';
import { slugActivo } from '../../features/equipo/api';
import {
  SECCIONES,
  TEMA_POR_DEFECTO,
  parsearTemaConfig,
  type IdSeccion,
  type TemaConfig,
} from '../../vitrina/gummi/tema';
import {
  SECCIONES_INDICE,
  TEMA_INDICE_POR_DEFECTO,
  parsearTemaIndice,
  type IdSeccionIndice,
  type TemaIndice,
} from '../../vitrina/indice/tema';
import { PLANTILLAS, normalizarPlantilla, type PlantillaId } from '../../vitrina/plantillas';
import type { ColeccionVitrina } from '../../vitrina/gummi/tipos';

/* Tokens del panel (iguales a ProductoForm): fondo #f6f6f7, superficie blanca,
 * texto #202223, secundario #6d7175, borde #e1e3e5, primario #0d5926 con
 * fondo claro #f0f7f2, crítico #d72c0d. */
const SOMBR = 'shadow-[0_1px_2px_rgba(0,0,0,0.06)]';

/** Espacios de imagen por plantilla (V39): clave del back. Sin imagen de
 * plantilla de relleno: lo que no se subió no se muestra (honesto). */
const SLOTS_GUMMI = [
  { clave: 'banner', etiqueta: 'Hero de inicio' },
  { clave: 'logo', etiqueta: 'Logo' },
  { clave: 'divisor', etiqueta: 'Divisor editorial' },
  { clave: 'salud_tall', etiqueta: 'Editorial · foto alta' },
  { clave: 'salud_top', etiqueta: 'Editorial · detalle' },
  { clave: 'salud_bottom', etiqueta: 'Editorial · ingredientes' },
  { clave: 'galeria_1', etiqueta: 'Galería 1' },
  { clave: 'galeria_2', etiqueta: 'Galería 2' },
  { clave: 'galeria_3', etiqueta: 'Galería 3' },
  { clave: 'galeria_4', etiqueta: 'Galería 4' },
  { clave: 'galeria_5', etiqueta: 'Galería 5' },
];

const SLOTS_INDICE = [
  { clave: 'banner', etiqueta: 'Foto de Historia' },
  { clave: 'logo', etiqueta: 'Logo' },
  { clave: 'salud_tall', etiqueta: 'Editorial · foto alta' },
  { clave: 'salud_top', etiqueta: 'Editorial · detalle' },
  { clave: 'salud_bottom', etiqueta: 'Editorial · ingredientes' },
  { clave: 'galeria_1', etiqueta: 'Galería 1' },
  { clave: 'galeria_2', etiqueta: 'Galería 2' },
  { clave: 'galeria_3', etiqueta: 'Galería 3' },
  { clave: 'galeria_4', etiqueta: 'Galería 4' },
  { clave: 'galeria_5', etiqueta: 'Galería 5' },
];

/** Pestañas del panel izquierdo con icono apilado sobre la etiqueta. */
const TABS = [
  { id: 'secciones', etiqueta: 'Secciones', Icono: LayoutList },
  { id: 'marca', etiqueta: 'Marca', Icono: Palette },
  { id: 'imagenes', etiqueta: 'Imágenes', Icono: ImageIcon },
  { id: 'paginas', etiqueta: 'Páginas', Icono: FileText },
] as const;

/** Espacio de imagen de la plantilla: miniatura + subida por arrastre/clic
 * + Quitar (vuelve la imagen de la plantilla). Estilo de la grilla del editor. */
function SlotImagenTema({
  etiqueta,
  preview,
  subiendo,
  enUso,
  onArchivo,
  onQuitar,
}: {
  etiqueta: string;
  preview: string | null;
  subiendo: boolean;
  enUso: boolean;
  onArchivo: (f: File) => void;
  onQuitar: () => void;
}) {
  const [arrastrando, setArrastrando] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col">
      <div
        role="button"
        tabIndex={0}
        onClick={() => !subiendo && input.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !subiendo) input.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!subiendo) setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastrando(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onArchivo(f);
        }}
        className={
          subiendo
            ? `flex aspect-[4/3] w-full items-center justify-center rounded-lg border border-[#e1e3e5] bg-[#fafafa] text-[11px] font-medium text-[#6d7175] ${SOMBR}`
            : arrastrando
              ? 'flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[#0d5926] bg-[#f0f7f2] p-2 text-center'
              : preview
                ? `relative block aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-lg border border-[#e1e3e5] bg-[#fafafa] ${SOMBR}`
                : `flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[#d72c0d]/40 bg-[#fdecea]/40 p-2 text-center transition-colors hover:bg-[#fdecea]/70`
        }
      >
        {subiendo ? (
          <span>Subiendo…</span>
        ) : preview ? (
          <>
            <img src={preview} alt={etiqueta} className="h-full w-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-[11px] font-semibold text-white opacity-0 transition-opacity hover:opacity-100">
              Cambiar imagen
            </span>
          </>
        ) : (
          <>
            <ImagePlus className="h-5 w-5 text-[#d72c0d]" />
            <span className="text-[11px] font-medium text-[#202223]">Arrastra o clic</span>
          </>
        )}
        <input
          ref={input}
          type="file"
          className="hidden"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onArchivo(f);
            e.target.value = '';
          }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between gap-1 px-0.5">
        <span className="truncate text-[12px] font-semibold text-[#202223]">{etiqueta}</span>
        {enUso ? (
          <button
            type="button"
            onClick={onQuitar}
            disabled={subiendo}
            title="Quitar (deja el espacio vacío)"
            className="shrink-0 text-[12px] font-medium text-[#d72c0d] hover:underline disabled:opacity-50"
          >
            Quitar
          </button>
        ) : (
          <span className="shrink-0 text-[11px] text-[#6d7175]">Vacío</span>
        )}
      </div>
    </div>
  );
}

/** Conmutador tipo switch del editor (en vez de checkbox). */
function Interruptor({
  etiqueta,
  ayuda,
  valor,
  alCambiar,
}: {
  etiqueta: string;
  ayuda?: string;
  valor: boolean;
  alCambiar: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span>
        <span className="block text-sm font-semibold text-[#202223]">{etiqueta}</span>
        {ayuda && <span className="block text-xs text-[#6d7175]">{ayuda}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={valor}
        onClick={() => alCambiar(!valor)}
        className={`relative h-5 w-10 shrink-0 rounded-full p-0.5 transition-colors ${
          valor ? 'bg-[#0d5926]' : 'bg-[#e1e3e5]'
        }`}
      >
        <span
          className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
            valor ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

/** Campo etiquetado del editor (input/select/textarea/checkbox/range pasan por aquí). */
function Fila({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-[#e1e3e5] [&_input]:bg-white [&_input]:px-3 [&_input]:py-1.5 [&_input]:text-sm [&_input]:text-[#202223] [&_input]:outline-none [&_input]:transition-colors [&_input]:focus:border-[#0d5926] [&_input]:focus:ring-1 [&_input]:focus:ring-[#0d5926] [&_select]:w-full [&_select]:cursor-pointer [&_select]:rounded-lg [&_select]:border [&_select]:border-[#e1e3e5] [&_select]:bg-white [&_select]:px-3 [&_select]:py-1.5 [&_select]:text-sm [&_select]:text-[#202223] [&_select]:outline-none [&_select]:transition-colors [&_select]:focus:border-[#0d5926] [&_textarea]:w-full [&_textarea]:rounded-lg [&_textarea]:border [&_textarea]:border-[#e1e3e5] [&_textarea]:bg-white [&_textarea]:px-3 [&_textarea]:py-1.5 [&_textarea]:text-sm [&_textarea]:leading-relaxed [&_textarea]:text-[#202223] [&_textarea]:outline-none [&_textarea]:transition-colors [&_textarea]:focus:border-[#0d5926] [&_textarea]:focus:ring-1 [&_textarea]:focus:ring-[#0d5926]">
      <span className="text-xs font-semibold text-[#202223]">{label}</span>
      {children}
    </label>
  );
}

/** Editor de temas estilo Shopify (pantalla completa, sin sidebar admin):
 * panel único con pestañas, ajustes + árbol, lienzo con marco de navegador. */
export default function TemasPage() {
  const { accessToken, restaurando } = useAuth();
  const [slotSubiendo, setSlotSubiendo] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<TemaConfig | null>(null);
  const [borrador, setBorrador] = useState<TemaConfig>(structuredClone(TEMA_POR_DEFECTO));
  const [guardadoI, setGuardadoI] = useState<TemaIndice | null>(null);
  const [borradorI, setBorradorI] = useState<TemaIndice>(structuredClone(TEMA_INDICE_POR_DEFECTO));
  /** Crudo guardado (claves de ambas plantillas conviven en el mismo JSON). */
  const [baseCruda, setBaseCruda] = useState<Record<string, unknown>>({});
  const [plantilla, setPlantilla] = useState<PlantillaId>('gummi');
  const [plantillaGuardada, setPlantillaGuardada] = useState<PlantillaId>('gummi');
  const [seleccion, setSeleccion] = useState<string>('hero');
  const [vista, setVista] = useState<'escritorio' | 'movil'>('escritorio');
  // En pantallas chicas se arranca en vista móvil (el interruptor solo
  // existe desde sm); el usuario puede cambiarla donde el interruptor vive.
  useEffect(() => {
    try {
      if (window.matchMedia('(max-width: 1023.98px)').matches) setVista('movil');
    } catch {
      /* sin matchMedia: se queda escritorio */
    }
  }, []);
  const [colecciones, setColecciones] = useState<ColeccionVitrina[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const slug = slugActivo();

  /** Pestaña del panel izquierdo: secciones | marca | imagenes | paginas. */
  const [tabIzq, setTabIzq] = useState<'secciones' | 'marca' | 'imagenes' | 'paginas'>('secciones');
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [color, setColor] = useState('#0d5926');
  const [activa, setActiva] = useState(true);
  const [marcaGuardada, setMarcaGuardada] = useState({
    nombre: '',
    descripcion: '',
    logoUrl: '',
    bannerUrl: '',
    color: '#0d5926',
  });
  /** Solo el propietario publica (el back lo exige con 403). */
  const [soloLectura, setSoloLectura] = useState(false);

  useEffect(() => {
    if (!accessToken || !slug) {
      setCargando(false);
      return;
    }
    obtenerTema(accessToken, slug)
      .then(({ templateId, config }) => {
        const p = normalizarPlantilla(templateId);
        setPlantilla(p);
        setPlantillaGuardada(p);
        setSeleccion(p === 'indice' ? 'portada' : 'hero');
        let crudo: Record<string, unknown> = {};
        try {
          const v = JSON.parse(config) as unknown;
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            crudo = v as Record<string, unknown>;
          }
        } catch {
          /* corrupto: se parte de vacío y cada parser pone sus defectos */
        }
        setBaseCruda(crudo);
        const tema = parsearTemaConfig(config);
        setGuardado(tema);
        setBorrador(structuredClone(tema));
        const temaI = parsearTemaIndice(config);
        setGuardadoI(temaI);
        setBorradorI(structuredClone(temaI));
        setError(null);
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'No se pudo cargar el tema'),
      )
      .finally(() => setCargando(false));
    listarColecciones(slug).then(setColecciones).catch(() => {});
    obtenerTienda(accessToken)
      .then((t) => {
        setNombre(t.nombre);
        setDescripcion(t.descripcion ?? '');
        setLogoUrl(t.logoUrl ?? '');
        setBannerUrl(t.bannerUrl ?? '');
        setColor(t.colorPrincipal ?? '#0d5926');
        setActiva(t.activa);
        setMarcaGuardada({
          nombre: t.nombre,
          descripcion: t.descripcion ?? '',
          logoUrl: t.logoUrl ?? '',
          bannerUrl: t.bannerUrl ?? '',
          color: t.colorPrincipal ?? '#0d5926',
        });
      })
      .catch(() => {});
    if (slug) {
      misTiendas(accessToken)
        .then((tiendas) => {
          const mia = tiendas.find((t) => t.slug === slug);
          setSoloLectura(!!mia && !!mia.rolTienda && mia.rolTienda !== 'store_owner');
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const sucioTema = useMemo(() => {
    if (plantilla !== plantillaGuardada) return true;
    const g = guardado !== null && JSON.stringify(guardado) !== JSON.stringify(borrador);
    const i = guardadoI !== null && JSON.stringify(guardadoI) !== JSON.stringify(borradorI);
    return g || i;
  }, [plantilla, plantillaGuardada, guardado, borrador, guardadoI, borradorI]);

  const sucioMarca =
    JSON.stringify(marcaGuardada) !==
    JSON.stringify({
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      logoUrl: logoUrl.trim(),
      bannerUrl: bannerUrl.trim(),
      color: color.trim(),
    });
  const sucioTotal = sucioTema || sucioMarca;

  /** Mezcla del borrador para previsualizar y publicar: las claves de ambas
   * plantillas conviven; imagenes y paginas vienen SIEMPRE de la plantilla
   * activa (cada una tiene sus propias claves). */
  function mezclaBorrador(): Record<string, unknown> {
    return {
      ...baseCruda,
      ...borrador,
      ...borradorI,
      imagenes: plantilla === 'indice' ? borradorI.imagenes : borrador.imagenes,
      paginas: plantilla === 'indice' ? borradorI.paginas : borrador.paginas,
    };
  }

  /** Guardado unificado: marca (PATCH /tienda) + tema (PATCH /tema). */
  async function onGuardarTodo() {
    if (!slug || soloLectura) return;
    setMsg(null);
    setError(null);
    setGuardando(true);
    try {
      if (sucioMarca) {
        const t = await actualizarTienda(accessToken as string, {
          nombre: nombre.trim(),
          descripcion: descripcion.trim() ? descripcion.trim() : null,
          logoUrl: logoUrl.trim() ? logoUrl.trim() : null,
          bannerUrl: bannerUrl.trim() ? bannerUrl.trim() : null,
          colorPrincipal: color.trim(),
        });
        setNombre(t.nombre);
        setDescripcion(t.descripcion ?? '');
        setLogoUrl(t.logoUrl ?? '');
        setBannerUrl(t.bannerUrl ?? '');
        setColor(t.colorPrincipal ?? '#0d5926');
        setActiva(t.activa);
        setMarcaGuardada({
          nombre: t.nombre,
          descripcion: t.descripcion ?? '',
          logoUrl: t.logoUrl ?? '',
          bannerUrl: t.bannerUrl ?? '',
          color: t.colorPrincipal ?? '#0d5926',
        });
      }
      if (sucioTema) {
        const mezcla = mezclaBorrador();
        const cambiaPlantilla = plantilla !== plantillaGuardada;
        await guardarTema(
          accessToken as string,
          slug,
          JSON.stringify(mezcla),
          cambiaPlantilla ? plantilla : undefined,
        );
        setGuardado(structuredClone(borrador));
        setGuardadoI(structuredClone(borradorI));
        setBaseCruda(mezcla);
        if (cambiaPlantilla) setPlantillaGuardada(plantilla);
      }
      setMsg('Publicado. Recarga tu tienda para verlo en vivo.');
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo guardar';
      setError(
        /403|Forbidden/i.test(m)
          ? 'Sin permiso para publicar (solo propietario con 2FA completo).'
          : m,
      );
    } finally {
      setGuardando(false);
    }
  }

  function onDescartarTodo() {
    if (guardado) setBorrador(structuredClone(guardado));
    if (guardadoI) setBorradorI(structuredClone(guardadoI));
    setPlantilla(plantillaGuardada);
    setSeleccion(plantillaGuardada === 'indice' ? 'portada' : 'hero');
    setNombre(marcaGuardada.nombre);
    setDescripcion(marcaGuardada.descripcion);
    setLogoUrl(marcaGuardada.logoUrl);
    setBannerUrl(marcaGuardada.bannerUrl);
    setColor(marcaGuardada.color);
    setMsg(null);
    setError(null);
  }

  /** iframe con el borrador (debounce para no recargar por tecla). */
  const [srcVista, setSrcVista] = useState('');
  const [vistaKey, setVistaKey] = useState(0);
  useEffect(() => {
    if (!slug) return;
    const t = setTimeout(() => {
      setSrcVista(`/t/${slug}?borrador=${encodeURIComponent(JSON.stringify(mezclaBorrador()))}&plantilla=${plantilla}`);
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, borrador, borradorI, plantilla]);

  const panelRef = useRef<HTMLDivElement>(null);
  const ajustesRef = useRef<HTMLDivElement>(null);

  /** Al cambiar de pestaña, el panel vuelve arriba. */
  useEffect(() => {
    if (panelRef.current) {
      panelRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [tabIzq]);

  useEffect(() => {
    if (tabIzq !== 'secciones') return;
    const doScroll = () => {
      if (panelRef.current) {
        panelRef.current.scrollTo({ top: 0, behavior: 'auto' });
      }
      if (ajustesRef.current) {
        ajustesRef.current.scrollIntoView({ block: 'start', behavior: 'auto' });
      }
    };
    doScroll();
    const t = window.setTimeout(doScroll, 50);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seleccion, tabIzq]);

  if (restaurando) return <p className="muted">Restaurando sesión.</p>;
  if (!accessToken) return <Navigate to="/login" replace />;
  function onRefrescar() {
    if (!slug) return;
    setSrcVista(`/t/${slug}?borrador=${encodeURIComponent(JSON.stringify(mezclaBorrador()))}&plantilla=${plantilla}`);
    setVistaKey((k) => k + 1);
  }

  /** Imágenes de la plantilla (V39): subida y quitar inmediatas; el tema
   * config guarda la URL y el preview la muestra en vivo. */
  const espaciosImagen = plantilla === 'indice' ? SLOTS_INDICE : SLOTS_GUMMI;
  const borradorImagenes =
    (plantilla === 'indice' ? borradorI.imagenes : borrador.imagenes) ?? {};

  async function subirSlotImagen(clave: string, archivo: File) {
    if (!accessToken || !slug || soloLectura) return;
    setSlotSubiendo(clave);
    setError(null);
    try {
      const url = await subirImagenTema(accessToken, slug, clave, archivo);
      if (plantilla === 'indice') {
        setBorradorI((b) => ({ ...b, imagenes: { ...b.imagenes, [clave]: url } }));
      } else {
        setBorrador((b) => ({ ...b, imagenes: { ...b.imagenes, [clave]: url } }));
      }
      /** El logo y el banner se guardan también en columnas de Tienda: alineo
       * el estado de marca para que Guardar no los machaque con lo viejo. */
      if (clave === 'logo') {
        setLogoUrl(url);
        setMarcaGuardada((m) => ({ ...m, logoUrl: url }));
      } else if (clave === 'banner') {
        setBannerUrl(url);
        setMarcaGuardada((m) => ({ ...m, bannerUrl: url }));
      }
      onRefrescar();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo subir la imagen');
    } finally {
      setSlotSubiendo(null);
    }
  }

  async function quitarSlotImagen(clave: string) {
    if (!accessToken || !slug || soloLectura) return;
    setSlotSubiendo(clave);
    setError(null);
    try {
      await quitarImagenTema(accessToken, slug, clave);
      if (plantilla === 'indice') {
        setBorradorI((b) => {
          const n = { ...b.imagenes };
          delete n[clave];
          return { ...b, imagenes: n };
        });
      } else {
        setBorrador((b) => {
          const n = { ...b.imagenes };
          delete n[clave];
          return { ...b, imagenes: n };
        });
      }
      if (clave === 'logo') {
        setLogoUrl('');
        setMarcaGuardada((m) => ({ ...m, logoUrl: '' }));
      } else if (clave === 'banner') {
        setBannerUrl('');
        setMarcaGuardada((m) => ({ ...m, bannerUrl: '' }));
      }
      onRefrescar();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo quitar');
    } finally {
      setSlotSubiendo(null);
    }
  }

  /** Páginas informativas: lectura y edición según plantilla. */
  function paginaValor(p: 'nosotros' | 'contacto', campo: string): string {
    const pag = plantilla === 'indice' ? borradorI.paginas[p] : borrador.paginas[p];
    return (pag as unknown as Record<string, string> | undefined)?.[campo] ?? '';
  }

  function setPagina(p: 'nosotros' | 'contacto', campo: string, valor: string) {
    const aplicar = (b: Record<string, unknown>) => {
      const paginas = { ...(b.paginas as Record<string, unknown> | undefined) };
      paginas[p] = { ...((paginas[p] as unknown as Record<string, string>) ?? {}), [campo]: valor };
      return { ...b, paginas };
    };
    if (plantilla === 'indice') {
      setBorradorI((b) => aplicar(b as unknown as Record<string, unknown>) as typeof b);
    } else {
      setBorrador((b) => aplicar(b as unknown as Record<string, unknown>) as typeof b);
    }
  }

  function alternar(id: string) {
    if (plantilla === 'indice') {
      const k = id as IdSeccionIndice;
      setBorradorI((b) => {
        const n = structuredClone(b);
        if (k === 'portada') n.portada.visible = !n.portada.visible;
        else if (k === 'lookbook') n.lookbook.visible = !n.lookbook.visible;
        else if (k === 'catalogo') n.catalogo.visible = !n.catalogo.visible;
        else if (k === 'historia') n.historia.visible = !n.historia.visible;
        else if (k === 'anuncio') n.anuncio.visible = !n.anuncio.visible;
        else if (k === 'beneficios') n.beneficios.visible = !n.beneficios.visible;
        else if (k === 'boletin') n.boletin.visible = !n.boletin.visible;
        else if (k === 'deal') n.deal.visible = !n.deal.visible;
        else if (k === 'novedades') n.novedades.visible = !n.novedades.visible;
        else if (k === 'editorial') n.editorial.visible = !n.editorial.visible;
        else if (k === 'galeria') n.galeria.visible = !n.galeria.visible;
        else if (k === 'shopAll') n.shopAll.visible = !n.shopAll.visible;
        else if (k === 'pie') n.pieVisible = !n.pieVisible;
        return n;
      });
      return;
    }
    const k = id as IdSeccion;
    setBorrador((b) => {
      const n = structuredClone(b);
      if (k === 'pie') n.pieVisible = !n.pieVisible;
      else if (k === 'anuncio') n.anuncio.visible = !n.anuncio.visible;
      else if (k === 'hero') n.hero.visible = !n.hero.visible;
      else if (k === 'destacados') n.destacados.visible = !n.destacados.visible;
      else if (k === 'beneficios') n.beneficios.visible = !n.beneficios.visible;
      else if (k === 'boletin') n.boletin.visible = !n.boletin.visible;
      else if (k === 'deal') n.deal.visible = !n.deal.visible;
      else if (k === 'novedades') n.novedades.visible = !n.novedades.visible;
      else if (k === 'editorial') n.editorial.visible = !n.editorial.visible;
      else if (k === 'galeria') n.galeria.visible = !n.galeria.visible;
      else if (k === 'shopAll') n.shopAll.visible = !n.shopAll.visible;
      return n;
    });
  }

  function visible(id: string): boolean {
    if (plantilla === 'indice') {
      const k = id as IdSeccionIndice;
      if (k === 'portada') return borradorI.portada.visible;
      if (k === 'lookbook') return borradorI.lookbook.visible;
      if (k === 'catalogo') return borradorI.catalogo.visible;
      if (k === 'historia') return borradorI.historia.visible;
      if (k === 'anuncio') return borradorI.anuncio.visible;
      if (k === 'beneficios') return borradorI.beneficios.visible;
      if (k === 'boletin') return borradorI.boletin.visible;
      if (k === 'deal') return borradorI.deal.visible;
      if (k === 'novedades') return borradorI.novedades.visible;
      if (k === 'editorial') return borradorI.editorial.visible;
      if (k === 'galeria') return borradorI.galeria.visible;
      if (k === 'shopAll') return borradorI.shopAll.visible;
      if (k === 'pie') return borradorI.pieVisible;
      return true;
    }
    const k = id as IdSeccion;
    if (k === 'pie') return borrador.pieVisible;
    if (k === 'anuncio') return borrador.anuncio.visible;
    if (k === 'hero') return borrador.hero.visible;
    if (k === 'destacados') return borrador.destacados.visible;
    if (k === 'beneficios') return borrador.beneficios.visible;
    if (k === 'boletin') return borrador.boletin.visible;
    if (k === 'deal') return borrador.deal.visible;
    if (k === 'novedades') return borrador.novedades.visible;
    if (k === 'editorial') return borrador.editorial.visible;
    if (k === 'galeria') return borrador.galeria.visible;
    if (k === 'shopAll') return borrador.shopAll.visible;
    return true;
  }

  const grupos: Array<{
    grupo: string;
    secciones: Array<{ id: string; etiqueta: string; ayuda: string }>;
  }> = plantilla === 'indice' ? SECCIONES_INDICE : SECCIONES;
  const seccionActual = grupos.flatMap((g) => g.secciones).find((s) => s.id === seleccion);

  /** Restaura solo la sección elegida desde lo guardado. */
  function revertirSeccion() {
    if (plantilla === 'indice') {
      if (!guardadoI) return;
      const k = seleccion as IdSeccionIndice;
      setBorradorI((b) => {
        const n = structuredClone(b);
        const g = structuredClone(guardadoI);
        (n as unknown as Record<string, unknown>)[k] = (g as unknown as Record<string, unknown>)[k];
        return n;
      });
      return;
    }
    if (!guardado) return;
    const k = seleccion as IdSeccion;
    setBorrador((b) => {
      const n = structuredClone(b);
      const g = structuredClone(guardado);
      if (k === 'pie') {
        n.pieVisible = g.pieVisible;
      } else {
        (n as unknown as Record<string, unknown>)[k] = (g as unknown as Record<string, unknown>)[k];
      }
      return n;
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f6f7] text-[#202223] lg:h-screen lg:overflow-hidden">
      {/* Barra del editor (56px): volver + plantilla + estado | dispositivos | acciones */}
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#e1e3e5] bg-white px-2 sm:gap-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <Link
            to="/tienda/guia"
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[#202223] no-underline transition-colors hover:bg-[#f6f6f7] sm:px-2.5"
          >
            <ArrowLeft className="h-4 w-4 text-[#6d7175]" /> <span className="hidden min-[420px]:inline">Volver</span>
          </Link>
          <span className="h-4 w-px bg-[#e1e3e5]" />
          <label
            className="flex min-w-0 items-center gap-2 rounded-lg border border-[#e1e3e5]/70 bg-white px-2 py-1 text-[13px] transition-colors hover:bg-[#fafafa] sm:px-2.5"
            title="Elegir plantilla de la tienda"
          >
            <span className="grid h-4 w-5 place-items-center rounded-sm border border-[#0d5926]">
              <span className="block h-1.5 w-full border-b border-[#0d5926]" />
            </span>
            <select
              value={plantilla}
              disabled={soloLectura}
              onChange={(e) => {
                const p = e.target.value as PlantillaId;
                setPlantilla(p);
                setSeleccion(p === 'indice' ? 'portada' : 'hero');
              }}
              title={soloLectura ? 'Solo el propietario puede publicar' : 'Elegir plantilla de la tienda'}
              className="max-w-[30vw] cursor-pointer appearance-none truncate bg-transparent pr-3 font-semibold text-[#202223] outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:max-w-none"
            >
              {PLANTILLAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none -ml-3 h-3.5 w-3.5 text-[#6d7175]" />
          </label>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#202223] px-2.5 py-1 text-[11px] font-semibold text-white">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#c3e3cc]" /> En vivo
          </span>
          {sucioTotal && (
            <span className="hidden rounded-full border border-[#e1e3e5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#202223] sm:inline">
              Sin guardar
            </span>
          )}
          {soloLectura && (
            <span className="hidden rounded-full border border-[#e1e3e5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6d7175] sm:inline">
              Solo lectura
            </span>
          )}
        </div>
        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center rounded-full border border-[#e1e3e5] bg-[#f6f6f7] p-0.5 sm:flex">
          <button
            type="button"
            title="Vista escritorio"
            onClick={() => setVista('escritorio')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
              vista === 'escritorio'
                ? 'border border-black/5 bg-white text-[#202223] shadow-sm'
                : 'text-[#6d7175] hover:text-[#202223]'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" /> Escritorio
          </button>
          <button
            type="button"
            title="Vista móvil"
            onClick={() => setVista('movil')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
              vista === 'movil'
                ? 'border border-black/5 bg-white text-[#202223] shadow-sm'
                : 'text-[#6d7175] hover:text-[#202223]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Móvil
          </button>
        </div>
        <div className="flex items-center gap-2">
          {slug && (
            <a
              href={`/t/${slug}`}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-[#202223] no-underline transition-colors hover:bg-[#f6f6f7] md:flex"
            >
              <Store className="h-4 w-4 text-[#6d7175]" /> Ver tienda
            </a>
          )}
          {sucioTotal && (
            <button
              type="button"
              onClick={onDescartarTodo}
              className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#6d7175] transition-colors hover:bg-[#f6f6f7] hover:text-[#202223]"
            >
              Descartar
            </button>
          )}
          <button
            type="button"
            onClick={onGuardarTodo}
            disabled={guardando || !sucioTotal || soloLectura}
            title={soloLectura ? 'Solo el propietario puede publicar' : undefined}
            className="flex items-center gap-1.5 rounded-lg bg-[#0d5926] px-4 py-1.5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0a461e] disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" /> {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </header>

      {msg && (
        <p className="mx-3 mt-2 flex items-center gap-2 overflow-hidden rounded-lg bg-white p-2.5 text-[13px] font-medium text-[#202223] shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
          <Check className="h-4 w-4 shrink-0 text-[#0d5926]" /> {msg}
        </p>
      )}
      {error && (
        <p className="mx-3 mt-2 flex items-center gap-2 overflow-hidden rounded-lg border border-[#fdecea] bg-[#fdecea]/60 p-2.5 text-[13px] font-semibold text-[#d72c0d]">
          {error}
        </p>
      )}
      {soloLectura && slug && (
        <p className="mx-3 mt-2 rounded-lg border border-[#e1e3e5] bg-white p-2.5 text-[13px] text-[#6d7175]">
          Solo lectura: explora y previsualiza. Solo el propietario publica cambios.
        </p>
      )}

      {!slug ? (
        <div className="flex flex-1 items-start justify-center p-6">
          <div className="w-full max-w-md rounded-xl border border-[#e1e3e5] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
            <p className="text-xl font-bold text-[#202223]">Elige tu tienda</p>
            <p className="mt-2 text-sm leading-6 text-[#6d7175]">
              Elige primero tu tienda en{' '}
              <Link
                to="/tiendas"
                className="rounded-lg bg-[#0d5926] px-3 py-1.5 text-[13px] font-semibold text-white no-underline hover:bg-[#0a461e]"
              >
                Mis tiendas
              </Link>
              .
            </p>
          </div>
        </div>
      ) : cargando ? (
        <p className="p-4 text-sm text-[#6d7175]">Cargando tema.</p>
      ) : (
        <main className="flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
          {/* Panel único (330px): pestañas apiladas + contenido de la pestaña */}
          <aside className="flex w-full shrink-0 flex-col bg-white lg:w-[330px] lg:overflow-hidden lg:border-b-0 lg:border-r lg:border-[#e1e3e5] border-b border-[#e1e3e5]">
            <div className="grid shrink-0 grid-cols-4 border-b border-[#e1e3e5] text-center">
              {TABS.map(({ id, etiqueta, Icono }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTabIzq(id);
                    if (id === 'secciones' && !seccionActual) {
                      setSeleccion(plantilla === 'indice' ? 'portada' : 'hero');
                    }
                  }}
                  className={`flex flex-col items-center justify-center gap-1 border-b-2 px-1 py-2.5 transition-colors ${
                    tabIzq === id
                      ? 'border-[#0d5926] bg-[#f0f7f2] font-semibold text-[#0d5926]'
                      : 'border-transparent text-[#6d7175] hover:bg-[#f6f6f7]/60 hover:text-[#202223]'
                  }`}
                >
                  <Icono className="h-4 w-4" />
                  <span className="text-[11px] leading-tight">{etiqueta}</span>
                </button>
              ))}
            </div>

            <div ref={panelRef} className="flex-1 overflow-y-auto" style={{ overflowAnchor: 'none' as any }}>
              {tabIzq === 'secciones' ? (
                <>
                  {/* Ajustes de la sección elegida (vuelve al árbol con la flecha) */}
                  {seccionActual && (
                    <>
                      <div ref={ajustesRef} className="flex shrink-0 items-center justify-between border-b border-[#e1e3e5] bg-white px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSeleccion('')}
                            title="Volver al árbol de secciones"
                            className="-ml-1 rounded-lg p-1 text-[#6d7175] transition-colors hover:bg-[#f6f6f7] hover:text-[#202223]"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <div>
                            <span className="mb-0.5 block text-[11px] font-semibold uppercase leading-none tracking-wider text-[#6d7175]">
                              Secciones
                            </span>
                            <h2 className="text-base font-bold leading-tight text-[#202223]">
                              {seccionActual.etiqueta}
                            </h2>
                          </div>
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            visible(seleccion)
                              ? 'border-[#0d5926]/20 bg-[#f0f7f2] text-[#0d5926]'
                              : 'border-[#e1e3e5] bg-[#f6f6f7] text-[#6d7175]'
                          }`}
                        >
                          {visible(seleccion) ? 'Visible' : 'Oculta'}
                        </span>
                      </div>
                      <fieldset
                        disabled={soloLectura}
                        className="m-0 flex flex-col gap-3 border-0 p-4"
                      >
                        {plantilla === 'indice' ? (
                          <InspectorIndice
                            id={seleccion as IdSeccionIndice}
                            tema={borradorI}
                            setTema={setBorradorI}
                          />
                        ) : (
                          <Inspector
                            id={seleccion as IdSeccion}
                            tema={borrador}
                            setTema={setBorrador}
                            colecciones={colecciones}
                          />
                        )}
                      </fieldset>
                      <div className="border-t border-[#e1e3e5]/50 p-3">
                        <button
                          type="button"
                          onClick={revertirSeccion}
                          disabled={!guardado || soloLectura}
                          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-transparent px-3 py-2 text-xs font-medium text-[#6d7175] transition-colors hover:border-[#fdecea] hover:bg-[#fdecea]/40 hover:text-[#d72c0d] disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Restaurar sección
                        </button>
                      </div>
                    </>
                  )}
                  {/* Árbol compacto de secciones (siempre visible) */}
                  <div className="border-t border-[#e1e3e5]/60 bg-[#fafafa]/50 p-3">
                    <div className="mb-3 px-1">
                      <h3 className="text-[13px] font-bold text-[#202223]">
                        {seccionActual ? 'Árbol de secciones' : 'Página de inicio'}
                      </h3>
                      <p className="text-[11px] text-[#6d7175]">
                        Clic para ajustar · ojo para mostrar u ocultar
                      </p>
                    </div>
                    {grupos.map((g, gi) => (
                      <div key={g.grupo} className={gi < grupos.length - 1 ? 'mb-3' : ''}>
                        <span className="mb-1 block px-2 text-[10px] font-bold uppercase tracking-wider text-[#6d7175]">
                          {g.grupo}
                        </span>
                        <div className="space-y-1">
                          {g.secciones.map((s) => {
                            const activo = seleccion === s.id;
                            const alAire = visible(s.id);
                            return (
                              <div
                                key={s.id}
                                role="button"
                                tabIndex={0}
                                title={s.ayuda}
                                onClick={() => {
                                  setSeleccion(s.id);
                                  window.setTimeout(() => {
                                    if (panelRef.current) panelRef.current.scrollTo({ top: 0, behavior: 'auto' });
                                  }, 0);
                                }}
                                onKeyDown={(e) => e.key === 'Enter' && setSeleccion(s.id)}
                                className={`group flex h-10 cursor-pointer items-center justify-between rounded-lg px-2 text-xs transition-colors ${
                                  activo
                                    ? 'border-l-[3px] border-l-[#0d5926] border-y border-r border-[#e1e3e5]/50 bg-[#f0f7f2]'
                                    : 'border border-[#e1e3e5]/40 bg-white hover:bg-[#fafafa]'
                                } ${alAire ? '' : 'opacity-60'}`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <GripVertical
                                    className={`h-3.5 w-3.5 shrink-0 text-[#9aa0a6] ${
                                      activo ? 'text-[#0d5926]' : 'group-hover:text-[#6d7175]'
                                    }`}
                                  />
                                  <span
                                    className={`truncate font-medium ${
                                      activo
                                        ? 'font-bold text-[#0d5926]'
                                        : alAire
                                          ? 'text-[#202223]'
                                          : 'text-[#6d7175] line-through'
                                    }`}
                                  >
                                    {s.etiqueta}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  title={alAire ? 'Ocultar' : 'Mostrar'}
                                  disabled={soloLectura}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    alternar(s.id);
                                  }}
                                  className={`p-1 transition-colors disabled:opacity-40 ${
                                    activo
                                      ? 'text-[#0d5926] hover:text-[#0a461e]'
                                      : 'text-[#6d7175] hover:text-[#202223]'
                                  }`}
                                >
                                  {alAire ? (
                                    <Eye className="h-3.5 w-3.5" />
                                  ) : (
                                    <EyeOff className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : tabIzq === 'imagenes' ? (
                <div className="p-4">
                  <h2 className="text-[18px] font-bold leading-snug text-[#202223]">
                    Imágenes de la plantilla
                  </h2>
                  <p className="mt-1 text-[13px] leading-snug text-[#6d7175]">
                    Arrastra o haz clic para subir · Quitar deja el espacio vacío · Guardar publica
                  </p>
                  <fieldset
                    disabled={soloLectura}
                    className="mt-3 grid grid-cols-2 gap-3 border-0 p-0"
                  >
                    {espaciosImagen.map((s) => (
                      <SlotImagenTema
                        key={s.clave}
                        etiqueta={s.etiqueta}
                        preview={borradorImagenes[s.clave] ?? null}
                        subiendo={slotSubiendo === s.clave}
                        enUso={!!borradorImagenes[s.clave]}
                        onArchivo={(f) => subirSlotImagen(s.clave, f)}
                        onQuitar={() => quitarSlotImagen(s.clave)}
                      />
                    ))}
                  </fieldset>
                  {plantilla === 'indice' && (
                    <p className="mt-3 text-[12px] leading-5 text-[#6d7175]">
                      La plantilla Índice usa las fotos de tus productos en el resto del landing.
                    </p>
                  )}
                </div>
              ) : tabIzq === 'paginas' ? (
                <div className="p-4">
                  <h2 className="text-[18px] font-bold leading-snug text-[#202223]">
                    Páginas informativas
                  </h2>
                  <p className="mt-1 text-[13px] leading-snug text-[#6d7175]">
                    Lo que ven tus clientes en Nosotros y Contacto. Guardar lo publica en vivo.
                  </p>
                  <fieldset disabled={soloLectura} className="mt-3 space-y-3 border-0 p-0">
                    {(['nosotros', 'contacto'] as const).map((p) => (
                      <div key={p} className="rounded-lg border border-[#e1e3e5] bg-white p-3">
                        <span className="mb-2 block text-[11px] font-semibold uppercase text-[#6d7175]">
                          {p === 'nosotros' ? 'Nosotros' : 'Contacto'}
                        </span>
                        <div className="space-y-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#202223]">
                              Título
                            </label>
                            <input
                              value={paginaValor(p, 'titulo')}
                              onChange={(e) => setPagina(p, 'titulo', e.target.value)}
                              maxLength={80}
                              placeholder="Título de la página"
                              className="w-full rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 text-xs text-[#202223] outline-none transition-colors focus:border-[#0d5926] focus:ring-1 focus:ring-[#0d5926]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#202223]">
                              Subtítulo
                            </label>
                            <input
                              value={paginaValor(p, 'subtitulo')}
                              onChange={(e) => setPagina(p, 'subtitulo', e.target.value)}
                              maxLength={160}
                              placeholder="Subtítulo (opcional)"
                              className="w-full rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 text-xs text-[#202223] outline-none transition-colors focus:border-[#0d5926] focus:ring-1 focus:ring-[#0d5926]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#202223]">
                              Contenido
                            </label>
                            <textarea
                              value={paginaValor(p, 'texto')}
                              onChange={(e) => setPagina(p, 'texto', e.target.value)}
                              maxLength={4000}
                              rows={6}
                              placeholder="Escribe aquí el contenido de la página… (párrafos separados por línea en blanco)"
                              className="w-full resize-y rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 text-xs leading-relaxed text-[#202223] outline-none transition-colors focus:border-[#0d5926] focus:ring-1 focus:ring-[#0d5926]"
                            />
                          </div>
                          {p === 'contacto' && (
                            <div className="space-y-2 rounded-lg border border-[#e1e3e5]/60 bg-[#fafafa] p-2.5">
                              <p className="m-0 text-[10px] font-bold uppercase tracking-wider text-[#6d7175]">
                                Canales (solo los que llenes se muestran)
                              </p>
                              {[
                                { campo: 'email', etiqueta: 'Correo', placeholder: 'hola@tienda.pe' },
                                { campo: 'telefono', etiqueta: 'Teléfono', placeholder: '+51 999 888 777' },
                                { campo: 'whatsapp', etiqueta: 'WhatsApp', placeholder: 'https://wa.me/51999888777' },
                                { campo: 'direccion', etiqueta: 'Dirección', placeholder: 'Av. Principal 123, Lima' },
                                { campo: 'horario', etiqueta: 'Horario', placeholder: 'Lun a Sáb · 9:00 - 18:00' },
                                { campo: 'instagram', etiqueta: 'Instagram', placeholder: 'https://instagram.com/tienda' },
                                { campo: 'facebook', etiqueta: 'Facebook', placeholder: 'https://facebook.com/tienda' },
                                { campo: 'tiktok', etiqueta: 'TikTok', placeholder: 'https://tiktok.com/@tienda' },
                                { campo: 'web', etiqueta: 'Web', placeholder: 'https://tienda.pe' },
                              ].map(({ campo, etiqueta, placeholder }) => (
                                <div key={campo} className="flex items-center gap-2">
                                  <span className="w-20 shrink-0 text-[11px] font-semibold text-[#6d7175]">
                                    {etiqueta}
                                  </span>
                                  <input
                                    value={paginaValor(p, campo as 'titulo')}
                                    onChange={(e) => setPagina(p, campo as 'titulo', e.target.value)}
                                    maxLength={300}
                                    placeholder={placeholder}
                                    className="w-full rounded-lg border border-[#e1e3e5] bg-white px-2.5 py-1 text-xs text-[#202223] outline-none transition-colors focus:border-[#0d5926] focus:ring-1 focus:ring-[#0d5926]"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </fieldset>
                </div>
              ) : (
                <div className="p-4">
                  <h2 className="text-[18px] font-bold leading-snug text-[#202223]">
                    Marca de la tienda
                  </h2>
                  <p className="mt-1 text-[13px] leading-snug text-[#6d7175]">
                    Nombre, color e identidad. El slug no se puede cambiar.
                  </p>
                  <fieldset
                    disabled={soloLectura}
                    className="mt-3 flex min-w-0 flex-col gap-3 border-0 p-0"
                  >
                    <label className="flex flex-col gap-1.5 text-sm">
                      <span className="text-xs font-semibold text-[#202223]">
                        Nombre de la tienda
                      </span>
                      <input
                        required
                        maxLength={255}
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        placeholder="Ej. Gummi"
                        className="w-full rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 text-sm text-[#202223] outline-none transition-colors focus:border-[#0d5926] focus:ring-1 focus:ring-[#0d5926] disabled:bg-[#f6f6f7]"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-sm">
                      <span className="text-xs font-semibold text-[#202223]">Descripción</span>
                      <input
                        maxLength={255}
                        value={descripcion}
                        onChange={(e) => setDescripcion(e.target.value)}
                        placeholder="Ej. Diseño nordico"
                        className="w-full rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 text-sm text-[#202223] outline-none transition-colors focus:border-[#0d5926] focus:ring-1 focus:ring-[#0d5926] disabled:bg-[#f6f6f7]"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-sm">
                      <span className="text-xs font-semibold text-[#202223]">
                        Dirección (no se puede cambiar)
                      </span>
                      <input
                        value={slug ?? ''}
                        disabled
                        readOnly
                        className="w-full rounded-lg border border-[#e1e3e5] bg-[#f6f6f7] px-3 py-1.5 font-mono text-[13px] text-[#6d7175] outline-none"
                      />
                    </label>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-[#202223]">Color principal</span>
                      <span className="flex items-center gap-2">
                        <input
                          type="color"
                          value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : '#0d5926'}
                          onChange={(e) => setColor(e.target.value)}
                          className="h-8 w-10 shrink-0 cursor-pointer rounded border border-[#e1e3e5] bg-white p-0.5"
                        />
                        <input
                          value={color}
                          onChange={(e) => setColor(e.target.value)}
                          placeholder="#0d5926"
                          maxLength={7}
                          className="w-full rounded-lg border border-[#e1e3e5] bg-white px-3 py-1.5 font-mono text-[13px] text-[#202223] outline-none transition-colors focus:border-[#0d5926] focus:ring-1 focus:ring-[#0d5926] disabled:bg-[#f6f6f7]"
                        />
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-[#6d7175]">
                      El logo y el banner se suben en la pestaña «Imágenes».
                    </p>
                    <p className="text-[13px] text-[#6d7175]">
                      Estado: {activa ? 'activa' : 'suspendida'} — se publica con Guardar (arriba).
                    </p>
                  </fieldset>
                </div>
              )}
            </div>
          </aside>

          {/* Lienzo central: marco de navegador con la vista previa viva */}
          <section className="relative flex min-h-0 flex-1 overflow-hidden">
            <button
              type="button"
              onClick={onRefrescar}
              title="Actualizar vista previa"
              className={`absolute right-5 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#e1e3e5]/80 bg-white text-[#6d7175] shadow-[0_2px_8px_rgba(0,0,0,0.1)] transition-transform hover:scale-105 hover:text-[#202223] active:scale-95 ${SOMBR}`}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <div className="flex-1 overflow-y-auto bg-[#f6f6f7] p-4 lg:p-6">
              <div
                className={`mx-auto my-auto flex w-full flex-col overflow-hidden rounded-xl border border-[#e1e3e5] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-all ${
                  vista === 'movil' ? 'max-w-[400px]' : 'max-w-[1020px]'
                }`}
              >
                {/* Barra del navegador */}
                <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#e1e3e5] bg-[#fbfbfb] px-4">
                  <div className="flex w-16 items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#e1e3e5]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#e1e3e5]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#e1e3e5]" />
                  </div>
                  <div className="flex min-w-[200px] items-center justify-center gap-2 rounded-full border border-[#e1e3e5]/70 bg-white px-3 py-1 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                    <Lock className="h-3 w-3 text-[#0d5926]" />
                    <span className="font-mono text-[11px] font-medium text-[#202223]">
                      {slug ? `${slug}.mitienda.com` : '.'}
                    </span>
                  </div>
                  <div className="flex w-16 justify-end">
                    {slug && (
                      <a
                        href={`/t/${slug}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Abrir en nueva pestaña"
                        className="text-[#6d7175] hover:text-[#202223]"
                      >
                        <Store className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
                {/* Vista previa viva (iframe con el borrador) */}
                {srcVista ? (
                  <iframe
                    key={vistaKey}
                    title="Vista previa de la tienda"
                    src={srcVista}
                    className="block h-[70vh] w-full border-0 lg:h-[calc(100vh-11.5rem)]"
                  />
                ) : (
                  <p className="p-4 text-sm text-[#6d7175]">Preparando vista previa.</p>
                )}
              </div>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}

/* ============ Inspectores (lógica intacta, estilo del editor) ============ */

/** Inspector de la sección elegida (plantilla Índice). */
function InspectorIndice({
  id,
  tema,
  setTema,
}: {
  id: IdSeccionIndice;
  tema: TemaIndice;
  setTema: (f: (t: TemaIndice) => TemaIndice) => void;
}) {
  const cambiar = (f: (t: TemaIndice) => void) =>
    setTema((t) => {
      const n = structuredClone(t);
      f(n);
      return n;
    });

  if (id === 'anuncio') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar barra"
          valor={tema.anuncio.visible}
          alCambiar={(v) => cambiar((t) => (t.anuncio.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Texto">
          <input
            value={tema.anuncio.texto}
            onChange={(e) => cambiar((t) => (t.anuncio.texto = e.target.value))}
            maxLength={120}
          />
        </Fila>
      </>
    );
  }

  if (id === 'portada') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar portada"
          valor={tema.portada.visible}
          alCambiar={(v) => cambiar((t) => (t.portada.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Etiqueta pequeña">
          <input
            value={tema.portada.etiqueta}
            onChange={(e) => cambiar((t) => (t.portada.etiqueta = e.target.value))}
            maxLength={60}
          />
        </Fila>
        <Fila label="Titular (vacío = nombre de la tienda)">
          <input
            value={tema.portada.titulo}
            onChange={(e) => cambiar((t) => (t.portada.titulo = e.target.value))}
            maxLength={80}
          />
        </Fila>
        <Fila label="Subtítulo (vacío = descripción)">
          <textarea
            rows={2}
            value={tema.portada.subtitulo}
            onChange={(e) => cambiar((t) => (t.portada.subtitulo = e.target.value))}
            maxLength={200}
          />
        </Fila>
        <Fila label="Texto del botón (vacío = sin botón)">
          <input
            value={tema.portada.textoBoton}
            onChange={(e) => cambiar((t) => (t.portada.textoBoton = e.target.value))}
            maxLength={40}
          />
        </Fila>
      </>
    );
  }

  if (id === 'lookbook') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar carrusel"
          valor={tema.lookbook.visible}
          alCambiar={(v) => cambiar((t) => (t.lookbook.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.lookbook.titulo}
            onChange={(e) => cambiar((t) => (t.lookbook.titulo = e.target.value))}
            maxLength={60}
          />
        </Fila>
        <Fila label="Cuántos mostrar">
          <select
            value={tema.lookbook.limite}
            onChange={(e) => cambiar((t) => (t.lookbook.limite = Number(e.target.value)))}
          >
            {[2, 4, 6, 8].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Fila>
      </>
    );
  }

  if (id === 'catalogo') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar índice"
          valor={tema.catalogo.visible}
          alCambiar={(v) => cambiar((t) => (t.catalogo.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.catalogo.titulo}
            onChange={(e) => cambiar((t) => (t.catalogo.titulo = e.target.value))}
            maxLength={60}
          />
        </Fila>
        <p className="text-[13px] leading-5 text-[#6d7175]">
          Las filas usan tus colecciones y el buscador del catálogo real.
        </p>
      </>
    );
  }

  if (id === 'beneficios') {
    return (
      <>
        <Interruptor etiqueta="Mostrar sellos" valor={tema.beneficios.visible} alCambiar={(v) => cambiar((t) => (t.beneficios.visible = v))} />
        {tema.beneficios.items.map((it, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-lg border border-[#e1e3e5]/60 bg-[#fafafa] p-3">
            <Fila label={`Sello ${i + 1} · título`}>
              <input value={it.titulo} onChange={(e) => cambiar((t) => (t.beneficios.items[i].titulo = e.target.value))} maxLength={30} />
            </Fila>
            <Fila label="Texto">
              <input value={it.texto} onChange={(e) => cambiar((t) => (t.beneficios.items[i].texto = e.target.value))} maxLength={80} />
            </Fila>
          </div>
        ))}
      </>
    );
  }

  if (id === 'boletin') {
    return (
      <>
        <Interruptor etiqueta="Mostrar boletín" valor={tema.boletin.visible} alCambiar={(v) => cambiar((t) => (t.boletin.visible = v))} />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título"><input value={tema.boletin.titulo} onChange={(e) => cambiar((t) => (t.boletin.titulo = e.target.value))} maxLength={60} /></Fila>
        <Fila label="Texto"><textarea rows={2} value={tema.boletin.texto} onChange={(e) => cambiar((t) => (t.boletin.texto = e.target.value))} maxLength={200} /></Fila>
      </>
    );
  }

  if (id === 'editorial') {
    return (
      <>
        <Interruptor etiqueta="Mostrar sección" valor={tema.editorial.visible} alCambiar={(v) => cambiar((t) => (t.editorial.visible = v))} />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título"><input value={tema.editorial.titulo} onChange={(e) => cambiar((t) => (t.editorial.titulo = e.target.value))} maxLength={80} /></Fila>
        <Fila label="Texto"><textarea rows={3} value={tema.editorial.texto} onChange={(e) => cambiar((t) => (t.editorial.texto = e.target.value))} maxLength={400} /></Fila>
      </>
    );
  }

  if (id === 'galeria') {
    return (
      <>
        <Interruptor etiqueta="Mostrar sección" valor={tema.galeria.visible} alCambiar={(v) => cambiar((t) => (t.galeria.visible = v))} />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título"><input value={tema.galeria.titulo} onChange={(e) => cambiar((t) => (t.galeria.titulo = e.target.value))} maxLength={60} /></Fila>
      </>
    );
  }

  if (id === 'shopAll') {
    return (
      <>
        <Interruptor etiqueta="Mostrar sección" valor={tema.shopAll.visible} alCambiar={(v) => cambiar((t) => (t.shopAll.visible = v))} />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título"><input value={tema.shopAll.titulo} onChange={(e) => cambiar((t) => (t.shopAll.titulo = e.target.value))} maxLength={60} /></Fila>
        <Fila label="Subtítulo"><input value={tema.shopAll.subtitulo} onChange={(e) => cambiar((t) => (t.shopAll.subtitulo = e.target.value))} maxLength={120} /></Fila>
      </>
    );
  }

  if (id === 'deal') {
    return (
      <>
        <Interruptor etiqueta="Mostrar sección" valor={tema.deal.visible} alCambiar={(v) => cambiar((t) => (t.deal.visible = v))} />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título"><input value={tema.deal.titulo} onChange={(e) => cambiar((t) => (t.deal.titulo = e.target.value))} maxLength={60} /></Fila>
      </>
    );
  }

  if (id === 'novedades') {
    return (
      <>
        <Interruptor etiqueta="Mostrar sección" valor={tema.novedades.visible} alCambiar={(v) => cambiar((t) => (t.novedades.visible = v))} />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título"><input value={tema.novedades.titulo} onChange={(e) => cambiar((t) => (t.novedades.titulo = e.target.value))} maxLength={60} /></Fila>
      </>
    );
  }

  if (id === 'historia') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar sección"
          valor={tema.historia.visible}
        alCambiar={(v) => cambiar((t) => (t.historia.visible = v))}
      />
      <div className="h-px bg-[#e1e3e5]/50" />
      <Fila label="Título">
        <input
          value={tema.historia.titulo}
          onChange={(e) => cambiar((t) => (t.historia.titulo = e.target.value))}
          maxLength={80}
        />
      </Fila>
      <Fila label="Texto (vacío = descripción de la tienda)">
        <textarea
          rows={3}
          value={tema.historia.texto}
          onChange={(e) => cambiar((t) => (t.historia.texto = e.target.value))}
          maxLength={500}
        />
      </Fila>
      <p className="text-[13px] leading-5 text-[#6d7175]">
        La foto se cambia en la pestaña «Imágenes».
      </p>
    </>
  );
  }

  if (id === 'pie') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar pie"
          valor={tema.pieVisible}
          alCambiar={(v) => cambiar((t) => (t.pieVisible = v))}
        />
        <p className="text-[13px] leading-5 text-[#6d7175]">
          Enlaces, descripci�n y medios de pago.
        </p>
      </>
    );
  }

  return null;

}

/** Inspector de la sección elegida (plantilla Gummi). */
function Inspector({
  id,
  tema,
  setTema,
  colecciones,
}: {
  id: IdSeccion;
  tema: TemaConfig;
  setTema: (f: (t: TemaConfig) => TemaConfig) => void;
  colecciones: ColeccionVitrina[];
}) {
  const cambiar = (f: (t: TemaConfig) => void) =>
    setTema((t) => {
      const n = structuredClone(t);
      f(n);
      return n;
    });

  if (id === 'anuncio') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar barra"
          valor={tema.anuncio.visible}
          alCambiar={(v) => cambiar((t) => (t.anuncio.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Texto">
          <input
            value={tema.anuncio.texto}
            onChange={(e) => cambiar((t) => (t.anuncio.texto = e.target.value))}
            maxLength={120}
          />
        </Fila>
      </>
    );
  }

  if (id === 'hero') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar hero"
          valor={tema.hero.visible}
          alCambiar={(v) => cambiar((t) => (t.hero.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Etiqueta superior (vacío = sin etiqueta)">
          <input
            value={tema.hero.etiqueta}
            onChange={(e) => cambiar((t) => (t.hero.etiqueta = e.target.value))}
            maxLength={60}
          />
        </Fila>
        <Fila label="Título (vacío = nombre de la tienda)">
          <input
            value={tema.hero.titulo}
            onChange={(e) => cambiar((t) => (t.hero.titulo = e.target.value))}
            maxLength={80}
          />
        </Fila>
        <Fila label="Subtítulo (vacío = descripción)">
          <textarea
            rows={2}
            value={tema.hero.subtitulo}
            onChange={(e) => cambiar((t) => (t.hero.subtitulo = e.target.value))}
            maxLength={200}
          />
        </Fila>
        <Fila label="Texto del botón (vacío = sin botón)">
          <input
            value={tema.hero.textoBoton}
            onChange={(e) => cambiar((t) => (t.hero.textoBoton = e.target.value))}
            maxLength={40}
          />
        </Fila>
        <Fila label={`Oscurecer foto (${tema.hero.opacidad}%)`}>
          <input
            type="range"
            min={0}
            max={70}
            value={tema.hero.opacidad}
            onChange={(e) => cambiar((t) => (t.hero.opacidad = Number(e.target.value)))}
          />
        </Fila>
        <p className="text-[13px] leading-5 text-[#6d7175]">
          La foto se cambia en la pestaña «Imágenes».
        </p>
      </>
    );
  }

  if (id === 'destacados') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar carrusel"
          valor={tema.destacados.visible}
          alCambiar={(v) => cambiar((t) => (t.destacados.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.destacados.titulo}
            onChange={(e) => cambiar((t) => (t.destacados.titulo = e.target.value))}
            maxLength={60}
          />
        </Fila>
        <Fila label="Subtítulo">
          <input
            value={tema.destacados.subtitulo}
            onChange={(e) => cambiar((t) => (t.destacados.subtitulo = e.target.value))}
            maxLength={80}
          />
        </Fila>
        <Fila label="Colección (vacío = todo el catálogo)">
          <select
            value={tema.destacados.coleccion}
            onChange={(e) => cambiar((t) => (t.destacados.coleccion = e.target.value))}
          >
            <option value="">Todo el catálogo</option>
            {colecciones.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.titulo}
              </option>
            ))}
          </select>
        </Fila>
        <Fila label="Cuántos mostrar">
          <select
            value={tema.destacados.limite}
            onChange={(e) => cambiar((t) => (t.destacados.limite = Number(e.target.value)))}
          >
            {[2, 4, 6, 8].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Fila>
      </>
    );
  }

  if (id === 'beneficios') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar sellos"
          valor={tema.beneficios.visible}
          alCambiar={(v) => cambiar((t) => (t.beneficios.visible = v))}
        />
        {tema.beneficios.items.map((it, i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-lg border border-[#e1e3e5]/60 bg-[#fafafa] p-3"
          >
            <Fila label={`Sello ${i + 1} · título`}>
              <input
                value={it.titulo}
                onChange={(e) => cambiar((t) => (t.beneficios.items[i].titulo = e.target.value))}
                maxLength={30}
              />
            </Fila>
            <Fila label="Texto">
              <input
                value={it.texto}
                onChange={(e) => cambiar((t) => (t.beneficios.items[i].texto = e.target.value))}
                maxLength={80}
              />
            </Fila>
          </div>
        ))}
      </>
    );
  }

  if (id === 'boletin') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar boletín"
          valor={tema.boletin.visible}
          alCambiar={(v) => cambiar((t) => (t.boletin.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.boletin.titulo}
            onChange={(e) => cambiar((t) => (t.boletin.titulo = e.target.value))}
            maxLength={60}
          />
        </Fila>
        <Fila label="Texto">
          <textarea
            rows={2}
            value={tema.boletin.texto}
            onChange={(e) => cambiar((t) => (t.boletin.texto = e.target.value))}
            maxLength={200}
          />
        </Fila>
      </>
    );
  }

  if (id === 'deal') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar sección"
          valor={tema.deal.visible}
          alCambiar={(v) => cambiar((t) => (t.deal.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.deal.titulo}
            onChange={(e) => cambiar((t) => (t.deal.titulo = e.target.value))}
            maxLength={60}
          />
        </Fila>
      </>
    );
  }

  if (id === 'novedades') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar sección"
          valor={tema.novedades.visible}
          alCambiar={(v) => cambiar((t) => (t.novedades.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.novedades.titulo}
            onChange={(e) => cambiar((t) => (t.novedades.titulo = e.target.value))}
            maxLength={60}
          />
        </Fila>
      </>
    );
  }

  if (id === 'editorial') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar sección"
          valor={tema.editorial.visible}
          alCambiar={(v) => cambiar((t) => (t.editorial.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.editorial.titulo}
            onChange={(e) => cambiar((t) => (t.editorial.titulo = e.target.value))}
            maxLength={80}
          />
        </Fila>
        <Fila label="Texto">
          <textarea
            rows={3}
            value={tema.editorial.texto}
            onChange={(e) => cambiar((t) => (t.editorial.texto = e.target.value))}
            maxLength={400}
          />
        </Fila>
      </>
    );
  }

  if (id === 'galeria') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar sección"
          valor={tema.galeria.visible}
          alCambiar={(v) => cambiar((t) => (t.galeria.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.galeria.titulo}
            onChange={(e) => cambiar((t) => (t.galeria.titulo = e.target.value))}
            maxLength={60}
          />
        </Fila>
      </>
    );
  }

  if (id === 'shopAll') {
    return (
      <>
        <Interruptor
          etiqueta="Mostrar sección"
          valor={tema.shopAll.visible}
          alCambiar={(v) => cambiar((t) => (t.shopAll.visible = v))}
        />
        <div className="h-px bg-[#e1e3e5]/50" />
        <Fila label="Título">
          <input
            value={tema.shopAll.titulo}
            onChange={(e) => cambiar((t) => (t.shopAll.titulo = e.target.value))}
            maxLength={60}
          />
        </Fila>
        <Fila label="Subtítulo">
          <input
            value={tema.shopAll.subtitulo}
            onChange={(e) => cambiar((t) => (t.shopAll.subtitulo = e.target.value))}
            maxLength={120}
          />
        </Fila>
      </>
    );
  }

  return (
    <>
      <Interruptor
        etiqueta="Mostrar pie"
        valor={tema.pieVisible}
        alCambiar={(v) => cambiar((t) => (t.pieVisible = v))}
      />
      <p className="text-[13px] leading-5 text-[#6d7175]">
        Enlaces, descripción y medios de pago.
      </p>
    </>
  );
}
