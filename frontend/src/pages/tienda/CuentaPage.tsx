import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { useCliente } from '../../features/cliente/ClienteAuthContext';
import type { SesionCliente, PedidoMio } from '../../features/cliente/api';
import {
  perfilCliente,
  actualizarPerfil,
  entrarCliente,
  type PerfilCliente,
} from '../../features/cliente/api';
import type { Direccion } from '../../features/checkout/api';
import { listarDirecciones, crearDireccion, borrarDireccion } from '../../features/checkout/api';
import { misPedidos } from '../../features/cliente/api';
import { SidebarAreaCliente } from './SidebarAreaCliente';
import { useVitrinaCtx } from '../../vitrina/VitrinaContext';
import type { VitrinaTienda } from '../../vitrina/gummi/tipos';

/** Tema visual según la plantilla de la tienda (Índice = revista). */
function temaCuenta(esIndice: boolean) {
  if (esIndice) {
    return {
      page: 'min-h-screen bg-white text-[#111110]',
      muted: 'text-[#6e6c62]',
      card: 'rounded-2xl border border-[#e7e4da] bg-white p-5 shadow-sm',
      input:
        'w-full rounded-lg border border-[#e7e4da] bg-white px-3.5 py-2.5 text-xs text-[#111110] outline-none placeholder:text-[#6e6c62]/60 focus:border-[#111110] focus:ring-1 focus:ring-[#111110]',
      btn: 'rounded-lg bg-[#111110] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50',
      btnGhost:
        'rounded-lg border border-[#e7e4da] bg-white px-3.5 py-2 text-xs font-semibold text-[#111110] transition hover:bg-[#f7f6f1]',
      heading: 'text-[#111110]',
      accent: (a: string) => a,
    };
  }
  return {
    page: 'min-h-screen bg-[#FAF8F5] text-[#2D2826]',
    muted: 'text-[#7A726E]',
    card: 'rounded-2xl border border-[#EFEBE7] bg-white p-5 shadow-sm',
    input:
      'w-full rounded-xl border border-[#EFEBE7] bg-white px-3.5 py-2.5 text-xs text-[#2D2826] outline-none placeholder:text-[#7A726E]/60 focus:border-[#2D2826] focus:ring-1 focus:ring-[#2D2826]',
    btn: 'rounded-xl bg-[#2D2826] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50',
    btnGhost:
      'rounded-xl border border-[#EFEBE7] bg-white px-3.5 py-2 text-xs font-semibold text-[#2D2826] transition hover:bg-[#FAF8F5]',
    heading: 'text-[#2D2826]',
    accent: (a: string) => a,
  };
}

export default function CuentaPage() {
  const { slug = '' } = useParams();
  const { sesion, guardar, salir } = useCliente();
  const { tienda, sesionLista, esIndice } = useVitrinaCtx();
  const T = temaCuenta(!!esIndice);

  return (
    <div className={`${T.page} ${esIndice ? 'pt-28 pb-8 sm:pb-10' : 'py-8 sm:py-10'}`}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <nav aria-label="Ruta de navegación" className={`mb-6 flex items-center gap-2 text-xs ${T.muted}`}>
          <Link to={`/t/${slug}`} className="transition-colors hover:opacity-70">
            Inicio
          </Link>
          <span>/</span>
          <span className={`font-medium ${T.heading}`}>Mi Cuenta</span>
        </nav>

        {!sesionLista ? (
          <p className={`text-xs ${T.muted}`}>Verificando sesión.</p>
        ) : sesion ? (
          <DashboardCuenta sesion={sesion} tienda={tienda} alSalir={() => void salir()} esIndice={!!esIndice} T={T} />
        ) : (
          <FormEntrar slug={slug} onSesion={guardar} T={T} />
        )}
      </div>
    </div>
  );
}

/* ==================== Dashboard de cuenta (con sesión) ==================== */

function DashboardCuenta({
  sesion,
  tienda,
  alSalir,
  esIndice,
  T,
}: {
  sesion: SesionCliente;
  tienda: VitrinaTienda | null;
  alSalir: () => void;
  esIndice: boolean;
  T: ReturnType<typeof temaCuenta>;
}) {
  const [totalPedidos, setTotalPedidos] = useState(0);

  useEffect(() => {
    let viva = true;
    misPedidos(sesion)
      .then((lista: PedidoMio[]) => viva && setTotalPedidos(lista.length))
      .catch(() => {});
    return () => {
      viva = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion]);

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <SidebarAreaCliente
        sesion={sesion}
        tienda={tienda}
        activo="cuenta"
        totalPedidos={totalPedidos}
        alSalir={alSalir}
      />

      <div className="space-y-6 lg:col-span-8 xl:col-span-9">
<CardPerfil sesion={sesion} esIndice={esIndice} T={T} />
        <CardDirecciones sesion={sesion} esIndice={esIndice} T={T} />
      </div>
    </div>
  );
}

/* ---------- Perfil editable ---------- */

const inputBase = (esIndice: boolean) =>
  esIndice
    ? 'w-full rounded-lg border border-[#e7e4da] bg-white px-3.5 py-2.5 text-xs text-[#111110] outline-none placeholder:text-[#6e6c62]/60 focus:border-[#111110] focus:ring-1 focus:ring-[#111110]'
    : 'w-full rounded-xl border border-[#EFEBE7] bg-white px-3.5 py-2.5 text-xs text-[#2D2826] outline-none placeholder:text-[#7A726E]/60 focus:border-[#2D2826] focus:ring-1 focus:ring-[#2D2826]';

function CardPerfil({
  sesion,
  esIndice,
  T,
}: {
  sesion: SesionCliente;
  esIndice: boolean;
  T: ReturnType<typeof temaCuenta>;
}) {
  const [, setPerfil] = useState<PerfilCliente | null>(null);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [telefono, setTelefono] = useState('');
  const [marketing, setMarketing] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let viva = true;
    perfilCliente(sesion)
      .then((p) => {
        if (!viva) return;
        setPerfil(p);
        setNombre(p.nombre ?? '');
        setApellido(p.apellido ?? '');
        setTelefono(p.telefono ?? '');
        setMarketing(!!p.aceptaMarketing);
      })
      .catch(() => {});
    return () => {
      viva = false;
    };
  }, [sesion]);

  async function onGuardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setMsg(null);
    setError(null);
    try {
      const actualizado = await actualizarPerfil(sesion, {
        nombre: nombre.trim() || null,
        apellido: apellido.trim() || null,
        telefono: telefono.trim() || null,
        aceptaMarketing: marketing,
      });
      setPerfil(actualizado);
      setMsg('Perfil actualizado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setGuardando(false);
    }
  }

  const inp = inputBase(esIndice);

  return (
    <section className={T.card}>
      <h3 className={`m-0 text-sm font-bold ${T.heading}`}>Mi perfil</h3>
      <p className={`mt-1 text-xs ${T.muted}`}>
        Estos datos se usan para tus pedidos y envíos.
      </p>
      <form onSubmit={onGuardar} className="mt-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={`text-xs font-semibold ${T.heading}`}>Nombre</span>
            <input className={inp} value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={`text-xs font-semibold ${T.heading}`}>Apellido</span>
            <input className={inp} value={apellido} onChange={(e) => setApellido(e.target.value)} placeholder="Tu apellido" />
          </label>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className={`text-xs font-semibold ${T.heading}`}>Teléfono</span>
          <input className={inp} value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="+51 999 888 777" />
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
            className="h-4 w-4 accent-[#0d5926]"
          />
          <span className={T.muted}>Quiero recibir novedades y promociones por correo.</span>
        </label>
        {msg && <p className="text-xs font-semibold text-[#0d5926]">{msg}</p>}
        {error && <p className="text-xs font-semibold text-[#d72c0d]">{error}</p>}
        <button type="submit" disabled={guardando} className={T.btn}>
          {guardando ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </form>
    </section>
  );
}

/* ---------- Direcciones ---------- */

type FormDir = {
  linea1: string;
  linea2: string;
  ciudad: string;
  region: string;
  codigoPostal: string;
  pais: string;
};

const FORM_DIR_VACIO: FormDir = {
  linea1: '',
  linea2: '',
  ciudad: '',
  region: '',
  codigoPostal: '',
  pais: 'Perú',
};

function CardDirecciones({
  sesion,
  esIndice,
  T,
}: {
  sesion: SesionCliente;
  esIndice: boolean;
  T: ReturnType<typeof temaCuenta>;
}) {
  const [direcciones, setDirecciones] = useState<Direccion[]>([]);
  const [editando, setEditando] = useState<Direccion | null>(null);
const [form, setForm] = useState<FormDir>({ ...FORM_DIR_VACIO });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let viva = true;
    listarDirecciones(sesion)
      .then((ds) => viva && setDirecciones(ds))
      .catch(() => {});
    return () => {
      viva = false;
    };
  }, [sesion]);

  async function onGuardar(e: FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      if (editando?.id) {
        await borrarDireccion(sesion, editando.id);
        const creada = await crearDireccion(sesion, {
          linea1: form.linea1,
          linea2: form.linea2 || undefined,
          ciudad: form.ciudad || undefined,
          departamento: form.region || undefined,
          codigoPostal: form.codigoPostal || undefined,
          pais: form.pais || undefined,
        });
        setDirecciones((ds) => ds.filter((d) => d.id !== editando.id).concat(creada));
      } else {
        const creada = await crearDireccion(sesion, {
          linea1: form.linea1,
          linea2: form.linea2 || undefined,
          ciudad: form.ciudad || undefined,
          departamento: form.region || undefined,
          codigoPostal: form.codigoPostal || undefined,
          pais: form.pais || undefined,
        });
        setDirecciones((ds) => [...ds, creada]);
      }
      setEditando(null);
      setForm({ ...FORM_DIR_VACIO });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    } finally {
      setGuardando(false);
    }
  }

  async function onEliminar(id: number) {
    if (!confirm('¿Eliminar esta dirección?')) return;
    try {
      await borrarDireccion(sesion, id);
      setDirecciones((ds) => ds.filter((d) => d.id !== id));
      if (editando?.id === id) {
        setEditando(null);
        setForm({ ...FORM_DIR_VACIO });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar');
    }
  }

  const inp = inputBase(esIndice);

  return (
    <section className={T.card}>
      <div className="flex items-center justify-between">
        <h3 className={`m-0 text-sm font-bold ${T.heading}`}>Mis direcciones</h3>
        <button
          type="button"
          onClick={() => {
            setEditando(null);
            setForm({ ...FORM_DIR_VACIO });
          }}
          className={`inline-flex items-center gap-1 text-xs font-semibold ${T.muted} hover:opacity-80`}
        >
          <Plus className="h-3.5 w-3.5" /> Nueva
        </button>
      </div>

      {direcciones.length === 0 && (
        <p className={`mt-3 text-xs ${T.muted}`}>Aún no tienes direcciones guardadas.</p>
      )}
      {direcciones.length > 0 && (
        <ul className="mt-3 space-y-2">
          {direcciones.map((d) => (
            <li
              key={d.id}
              className={`flex items-start justify-between gap-3 rounded-xl border p-3 ${
                esIndice ? 'border-[#e7e4da] bg-[#f7f6f1]' : 'border-[#EFEBE7] bg-[#FAF8F5]'
              }`}
            >
              <div className="min-w-0">
                <p className={`truncate text-xs font-bold ${T.heading}`}>
                  {d.esPrincipal ? 'Principal' : 'Dirección'} 
                </p>
                <p className={`mt-0.5 text-xs ${T.muted}`}>
                  {[d.linea1, d.ciudad, d.pais].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditando(d);
                    setForm({
                      linea1: d.linea1,
                      linea2: '',
                      ciudad: d.ciudad ?? '',
                      region: '',
                      codigoPostal: '',
                      pais: d.pais ?? 'Perú',
                    });
                  }}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold ${T.muted} hover:opacity-80`}
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => void onEliminar(d.id)}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold text-[#d72c0d] hover:opacity-80"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onGuardar} className="mt-4 space-y-3 border-t border-[#e7e4da] pt-4">
        <p className={`text-xs font-bold ${T.heading}`}>
          {editando ? 'Editar dirección' : 'Nueva dirección'}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className={`text-xs font-semibold ${T.heading}`}>Dirección (línea 1)</span>
            <input className={inp} value={form.linea1} onChange={(e) => setForm((f) => ({ ...f, linea1: e.target.value }))} placeholder="Av. Principal 123" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={`text-xs font-semibold ${T.heading}`}>Línea 2</span>
            <input className={inp} value={form.linea2} onChange={(e) => setForm((f) => ({ ...f, linea2: e.target.value }))} placeholder="Dpto, piso…" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={`text-xs font-semibold ${T.heading}`}>Ciudad</span>
            <input className={inp} value={form.ciudad} onChange={(e) => setForm((f) => ({ ...f, ciudad: e.target.value }))} placeholder="Lima" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={`text-xs font-semibold ${T.heading}`}>Región/Estado</span>
            <input className={inp} value={form.region} onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))} placeholder="Lima" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={`text-xs font-semibold ${T.heading}`}>Código postal</span>
            <input className={inp} value={form.codigoPostal} onChange={(e) => setForm((f) => ({ ...f, codigoPostal: e.target.value }))} placeholder="15001" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={`text-xs font-semibold ${T.heading}`}>País</span>
            <input className={inp} value={form.pais} onChange={(e) => setForm((f) => ({ ...f, pais: e.target.value }))} placeholder="Perú" />
          </label>
        </div>
        {error && <p className="text-xs font-semibold text-[#d72c0d]">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={guardando} className={T.btn}>
            {guardando ? 'Guardando…' : editando ? 'Actualizar' : 'Guardar dirección'}
          </button>
          {editando && (
            <button
              type="button"
              onClick={() => {
                setEditando(null);
                setForm({ ...FORM_DIR_VACIO });
              }}
              className={T.btnGhost}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

/* ---------- Login del cliente ---------- */

function FormEntrar({
  slug,
  onSesion,
  T,
}: {
  slug: string;
  onSesion: (s: SesionCliente) => void;
  T: ReturnType<typeof temaCuenta>;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onEnviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const r = await entrarCliente({ slug, email: email.trim(), password });
      onSesion(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className={`${T.card} mx-auto max-w-md`}>
      <h3 className={`m-0 text-sm font-bold ${T.heading}`}>Entrar a mi cuenta</h3>
      <p className={`mt-1 text-xs ${T.muted}`}>
        Inicia sesión con tu correo y contraseña.
      </p>
      <form onSubmit={onEnviar} className="mt-4 space-y-3">
        <label className="flex flex-col gap-1.5">
          <span className={`text-xs font-semibold ${T.heading}`}>Correo electrónico</span>
          <input
            type="email"
            required
            className={T.input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tucorreo@ejemplo.com"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={`text-xs font-semibold ${T.heading}`}>Contraseña</span>
          <input
            type="password"
            required
            className={T.input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </label>
        {error && <p className="text-xs font-semibold text-[#d72c0d]">{error}</p>}
        <button type="submit" disabled={enviando} className={T.btn}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}