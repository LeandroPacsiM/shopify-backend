import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock, ShoppingBag } from 'lucide-react';
import { intentarRestaurar, useCliente } from '../../features/cliente/ClienteAuthContext';
import { entrarCliente, etiquetaEstadoPedido, registrarCliente } from '../../features/cliente/api';
import { obtenerCarrito } from '../../vitrina/gummi/api';
import type { CarritoVitrina, VitrinaTienda } from '../../vitrina/gummi/tipos';
import { obtenerTiendaPublica } from '../../vitrina/gummi/api';
import {
  confirmarOrden,
  crearDireccion,
  crearOrden,
  formatoPrecio,
  listarDirecciones,
  listarMetodosEnvio,
  type Checkout,
  type Direccion,
  type MetodoEnvio,
  type PedidoConfirmado,
} from '../../features/checkout/api';

type Paso = 'cuenta' | 'datos' | 'revision' | 'exito';

/** Checkout aislado `/checkout/:slug`: superficie propia (solo logo + volver),
 * cuenta CUSTOMER, datos, revisión con totales congelados y confirmación. */
export default function CheckoutPage() {
  const { slug = '' } = useParams();
  const { sesion, guardar } = useCliente();
  const [tienda, setTienda] = useState<VitrinaTienda | null>(null);
  const [carrito, setCarrito] = useState<CarritoVitrina | null>(null);
  const [metodos, setMetodos] = useState<MetodoEnvio[]>([]);
  const [direcciones, setDirecciones] = useState<Direccion[]>([]);
  const [paso, setPaso] = useState<Paso>('cuenta');
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [pedido, setPedido] = useState<PedidoConfirmado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);

  // Paso cuenta.
  const [modo, setModo] = useState<'entrar' | 'crear'>('entrar');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Paso datos.
  const [telefono, setTelefono] = useState('');
  const [notas, setNotas] = useState(() => {
    try {
      return localStorage.getItem(`nota-${slug}`) ?? '';
    } catch {
      return '';
    }
  });
  const [direccionId, setDireccionId] = useState<number | null>(null);
  const [mismaFacturacion, setMismaFacturacion] = useState(true);
  const [facturacionId, setFacturacionId] = useState<number | null>(null);
  const [metodoId, setMetodoId] = useState<number | null>(null);
  const [cupon, setCupon] = useState(() => {
    try {
      return localStorage.getItem(`cupon-${slug}`) ?? '';
    } catch {
      return '';
    }
  });
  const [nuevaDir, setNuevaDir] = useState({ linea1: '', linea2: '', ciudad: '', departamento: '', codigoPostal: '', pais: 'Perú' });
  const [mostrarDir, setMostrarDir] = useState(false);

  useEffect(() => {
    if (sesion) return;
    intentarRestaurar(slug)
      .then((s) => s && guardar(s))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  useEffect(() => {
    let viva = true;
    setCargando(true);
    Promise.all([
      obtenerTiendaPublica(slug),
      obtenerCarrito(slug),
      listarMetodosEnvio(slug).catch(() => [] as MetodoEnvio[]),
    ])
      .then(([t, c, m]) => {
        if (!viva) return;
        setTienda(t);
        setCarrito(c);
        setMetodos(m);
        if (m.length === 1) setMetodoId(m[0].id);
      })
      .catch(() => {})
      .finally(() => viva && setCargando(false));
    return () => {
      viva = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!sesion) {
      setPaso('cuenta');
      return;
    }
    setEmail((e) => e || sesion.email);
    listarDirecciones(sesion)
      .then((ds) => {
        setDirecciones(ds);
        const principal = ds.find((d) => d.esPrincipal) ?? ds[0] ?? null;
        setDireccionId((v) => v ?? principal?.id ?? null);
        setFacturacionId((v) => v ?? principal?.id ?? null);
        if (paso === 'cuenta') setPaso('datos');
      })
      .catch(() => {
        if (paso === 'cuenta') setPaso('datos');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion]);

  if (!slug) return <Navigate to="/" replace />;

  const lineas = carrito?.lineas ?? [];

  async function onCuenta(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setProcesando(true);
    try {
      const s =
        modo === 'crear'
          ? await registrarCliente({ slug, nombre, email, password })
          : await entrarCliente({ slug, email, password });
      guardar(s);
      setPassword('');
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo entrar';
      setError(/401|credenciales|inválid/i.test(m) ? 'Revisa tu correo y contraseña.' : m);
    } finally {
      setProcesando(false);
    }
  }

  async function onCrearDireccion(e: FormEvent) {
    e.preventDefault();
    if (!sesion || !nuevaDir.linea1.trim()) return;
    setError(null);
    setProcesando(true);
    try {
      const d = await crearDireccion(sesion, {
        linea1: nuevaDir.linea1.trim(),
        linea2: nuevaDir.linea2.trim() || undefined,
        ciudad: nuevaDir.ciudad.trim() || undefined,
        departamento: nuevaDir.departamento.trim() || undefined,
        codigoPostal: nuevaDir.codigoPostal.trim() || undefined,
        pais: nuevaDir.pais.trim() || undefined,
      });
      const ds = await listarDirecciones(sesion);
      setDirecciones(ds);
      setDireccionId(d.id);
      if (mismaFacturacion) setFacturacionId(d.id);
      setNuevaDir({ linea1: '', linea2: '', ciudad: '', departamento: '', codigoPostal: '', pais: 'Perú' });
      setMostrarDir(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la dirección');
    } finally {
      setProcesando(false);
    }
  }

  async function onCrearOrden(e: FormEvent) {
    e.preventDefault();
    if (!sesion || !carrito) return;
    if (!direccionId) {
      setError('Elige o crea tu dirección de envío.');
      return;
    }
    if (!metodoId) {
      setError('Elige un método de envío.');
      return;
    }
    setError(null);
    setProcesando(true);
    try {
      const chk = await crearOrden(sesion, {
        carritoToken: carrito.token,
        direccionEnvioId: direccionId,
        direccionFacturacionId: mismaFacturacion ? null : facturacionId,
        metodoEnvioId: metodoId,
        codigoDescuento: cupon.trim() || null,
        emailContacto: email.trim() || sesion.email,
        telefonoContacto: telefono.trim() || null,
        notasCliente: notas.trim() || null,
      });
      setCheckout(chk);
      setPaso('revision');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el checkout');
    } finally {
      setProcesando(false);
    }
  }

  async function onConfirmar() {
    if (!sesion || !checkout) return;
    setError(null);
    setProcesando(true);
    try {
      const p = await confirmarOrden(sesion, checkout.id);
      setPedido(p);
      setPaso('exito');
    } catch (err: unknown) {
      const m = err instanceof Error ? err.message : 'No se pudo confirmar';
      if (/precios cambiaron/i.test(m)) {
        setError('Los precios cambiaron. Vuelve a generar la revisión.');
        setCheckout(null);
        setPaso('datos');
      } else if (/sin stock|stock/i.test(m)) {
        setError(`Sin stock suficiente: ${m}. Ajusta tu bolsa e inténtalo de nuevo.`);
      } else if (/expirado/i.test(m)) {
        setError('El checkout expiró (30 min). Vuelve a generarlo.');
        setCheckout(null);
        setPaso('datos');
      } else if (/ya convertido/i.test(m)) {
        setError('Este checkout ya generó un pedido. Revisa tu cuenta.');
      } else {
        setError(m);
      }
    } finally {
      setProcesando(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f6f7] text-[#303030]">
      {/* Cabecera aislada: solo marca + volver (patrón Shopify). */}
      <header className="border-b border-[#e8e8ed] bg-white">
        <div className="mx-auto flex max-w-[880px] items-center justify-between px-4 py-3">
          <span className="flex items-center gap-2">
            {tienda?.logoUrl ? (
              <img src={tienda.logoUrl} alt={tienda.nombre} className="h-8 w-8 rounded-full object-cover" />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1a1a1a] text-xs font-bold text-white">
                {(tienda?.nombre ?? '?').slice(0, 2).toUpperCase()}
              </span>
            )}
            <span className="text-[15px] font-bold">{tienda?.nombre ?? 'Checkout'}</span>
          </span>
          <Link
            to={`/t/${slug}/carrito`}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#565d6d] no-underline hover:text-[#303030]"
          >
            <ArrowLeft size={14} /> Volver a la bolsa
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[880px] px-4 py-6">
        {cargando && <p className="text-sm text-[#565d6d]">Cargando checkout…</p>}

        {!cargando && lineas.length === 0 && paso !== 'exito' && (
          <div className="rounded-2xl border border-[#e8e8ed] bg-white p-8 text-center shadow-sm">
            <ShoppingBag size={28} className="mx-auto text-[#9aa0a6]" />
            <p className="m-0 mt-3 text-[15px] font-bold">Tu bolsa está vacía</p>
            <p className="mt-1 text-[13px] text-[#6d7175]">Agrega productos antes de pagar.</p>
            <Link
              to={`/t/${slug}`}
              className="mt-4 inline-block rounded-[10px] bg-[#303030] px-5 py-2 text-[13px] font-bold text-white no-underline"
            >
              Ver tienda
            </Link>
          </div>
        )}

        {!cargando && lineas.length > 0 && paso === 'cuenta' && (
          <section className="mx-auto max-w-[480px] rounded-2xl border border-[#e8e8ed] bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              {(['entrar', 'crear'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setModo(m);
                    setError(null);
                  }}
                  className={`rounded-[10px] px-4 py-1.5 text-[13px] font-bold ${
                    modo === m ? 'bg-[#303030] text-white' : 'bg-[#f3f3f3] text-[#565d6d]'
                  }`}
                >
                  {m === 'entrar' ? 'Entrar' : 'Crear cuenta'}
                </button>
              ))}
            </div>
            <h1 className="m-0 text-[20px] font-bold">Tu cuenta para pagar</h1>
            <p className="mt-1 text-[13px] text-[#6d7175]">
              El pedido queda a tu nombre en {tienda?.nombre ?? 'esta tienda'}.
            </p>
            <form onSubmit={onCuenta} className="mt-4 flex flex-col gap-3">
              {modo === 'crear' && (
                <label className="flex flex-col gap-1 text-[13px] font-semibold">
                  Nombre
                  <input
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    required
                    maxLength={100}
                    placeholder="Ej. María"
                    className="rounded-[10px] border border-[#e8e8ed] px-2.5 py-2 text-[14px] font-normal outline-none focus:border-[#303030]"
                  />
                </label>
              )}
              <label className="flex flex-col gap-1 text-[13px] font-semibold">
                Correo
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="tu@correo.com"
                  className="rounded-[10px] border border-[#e8e8ed] px-2.5 py-2 text-[14px] font-normal outline-none focus:border-[#303030]"
                />
              </label>
              <label className="flex flex-col gap-1 text-[13px] font-semibold">
                Contraseña{modo === 'crear' ? ' (mín. 8)' : ''}
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className="rounded-[10px] border border-[#e8e8ed] px-2.5 py-2 text-[14px] font-normal outline-none focus:border-[#303030]"
                />
              </label>
              <button
                type="submit"
                disabled={procesando}
                className="rounded-[10px] bg-[#303030] px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50"
              >
                {procesando ? 'Un momento…' : modo === 'crear' ? 'Crear cuenta y continuar' : 'Entrar y continuar'}
              </button>
            </form>
            {error && <p className="mt-3 rounded-[10px] bg-[#fdeceb] p-3 text-[13px] font-semibold text-[#d72c0d]">{error}</p>}
          </section>
        )}

        {!cargando && lineas.length > 0 && paso === 'datos' && sesion && (
          <form onSubmit={onCrearOrden} className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_320px]">
            <div className="flex flex-col gap-4">
              <section className="rounded-2xl border border-[#e8e8ed] bg-white p-5 shadow-sm">
                <h2 className="m-0 text-[15px] font-bold">Contacto</h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-[13px] font-semibold">
                    Correo
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={sesion.email}
                      className="rounded-[10px] border border-[#e8e8ed] px-2.5 py-2 text-[14px] font-normal outline-none focus:border-[#303030]"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[13px] font-semibold">
                    Teléfono <span className="font-normal text-[#9aa0a6]">(opcional)</span>
                    <input
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      maxLength={50}
                      placeholder="+51 999 888 777"
                      className="rounded-[10px] border border-[#e8e8ed] px-2.5 py-2 text-[14px] font-normal outline-none focus:border-[#303030]"
                    />
                  </label>
                </div>
                <label className="mt-3 flex flex-col gap-1 text-[13px] font-semibold">
                  Notas del pedido <span className="font-normal text-[#9aa0a6]">(opcional)</span>
                  <textarea
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    rows={2}
                    maxLength={1000}
                    placeholder="Ej. llamar antes de entregar"
                    className="resize-y rounded-[10px] border border-[#e8e8ed] px-2.5 py-2 text-[14px] font-normal outline-none focus:border-[#303030]"
                  />
                </label>
              </section>

              <section className="rounded-2xl border border-[#e8e8ed] bg-white p-5 shadow-sm">
                <h2 className="m-0 text-[15px] font-bold">Dirección de envío</h2>
                {direcciones.length === 0 && !mostrarDir && (
                  <p className="mt-2 text-[13px] text-[#6d7175]">
                    Aún no tienes direcciones. Crea la primera:
                  </p>
                )}
                {direcciones.length > 0 && (
                  <div className="mt-3 flex flex-col gap-2">
                    {direcciones.map((d) => (
                      <label
                        key={d.id}
                        className={`flex cursor-pointer items-start gap-2 rounded-[10px] border p-3 text-[13px] ${
                          direccionId === d.id ? 'border-[#303030] bg-[#f7f7f8]' : 'border-[#e8e8ed]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="dir-envio"
                          checked={direccionId === d.id}
                          onChange={() => {
                            setDireccionId(d.id);
                            if (mismaFacturacion) setFacturacionId(d.id);
                          }}
                          className="mt-0.5 accent-[#303030]"
                        />
                        <span>
                          <b>{d.linea1}</b>
                          <br />
                          <span className="text-[#6d7175]">
                            {[d.ciudad, d.pais].filter(Boolean).join(', ') || 'Sin ciudad'}
                            {d.esPrincipal ? ' · principal' : ''}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setMostrarDir((v) => !v)}
                  className="mt-3 text-[13px] font-bold text-[#303030] underline underline-offset-2"
                >
                  {mostrarDir ? 'Ocultar formulario' : '+ Nueva dirección'}
                </button>
                {mostrarDir && (
                  <div className="mt-3 grid grid-cols-1 gap-2 rounded-[10px] bg-[#f7f7f8] p-3 sm:grid-cols-2">
                    {(
                      [
                        ['linea1', 'Dirección *', 'Ej. Av. Lima 123', true],
                        ['linea2', 'Interior/depto.', 'Ej. Dpto 4B', false],
                        ['ciudad', 'Ciudad', 'Ej. Lima', false],
                        ['departamento', 'Departamento', 'Ej. Lima', false],
                        ['codigoPostal', 'Código postal', 'Ej. 15001', false],
                        ['pais', 'País', 'Perú', false],
                      ] as const
                    ).map(([k, etiqueta, ph, req]) => (
                      <label key={k} className="flex flex-col gap-1 text-[12px] font-semibold">
                        {etiqueta}
                        <input
                          value={nuevaDir[k]}
                          onChange={(e) => setNuevaDir({ ...nuevaDir, [k]: e.target.value })}
                          required={req}
                          maxLength={255}
                          placeholder={ph}
                          className="rounded-[10px] border border-[#e8e8ed] bg-white px-2.5 py-1.5 text-[13px] font-normal outline-none focus:border-[#303030]"
                        />
                      </label>
                    ))}
                    <span className="sm:col-span-2">
                      <button
                        type="button"
                        onClick={onCrearDireccion}
                        disabled={procesando || !nuevaDir.linea1.trim()}
                        className="rounded-[10px] bg-[#303030] px-4 py-1.5 text-[13px] font-bold text-white disabled:opacity-50"
                      >
                        Guardar dirección
                      </button>
                    </span>
                  </div>
                )}
                <label className="mt-3 flex items-center gap-2 text-[13px]">
                  <input
                    type="checkbox"
                    checked={mismaFacturacion}
                    onChange={(e) => {
                      setMismaFacturacion(e.target.checked);
                      if (e.target.checked) setFacturacionId(direccionId);
                    }}
                    className="h-4 w-4 accent-[#303030]"
                  />
                  La dirección de facturación es la misma
                </label>
                {!mismaFacturacion && direcciones.length > 0 && (
                  <label className="mt-2 flex flex-col gap-1 text-[13px] font-semibold">
                    Dirección de facturación
                    <select
                      value={facturacionId ?? ''}
                      onChange={(e) => setFacturacionId(Number(e.target.value) || null)}
                      className="rounded-[10px] border border-[#e8e8ed] bg-white px-2.5 py-2 text-[14px] font-normal outline-none"
                    >
                      <option value="">Elige…</option>
                      {direcciones.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.linea1} — {[d.ciudad, d.pais].filter(Boolean).join(', ')}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </section>

              <section className="rounded-2xl border border-[#e8e8ed] bg-white p-5 shadow-sm">
                <h2 className="m-0 text-[15px] font-bold">Envío</h2>
                {metodos.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[#d72c0d]">
                    Esta tienda aún no tiene métodos de envío activos.
                  </p>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    {metodos.map((m) => (
                      <label
                        key={m.id}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-[10px] border p-3 text-[13px] ${
                          metodoId === m.id ? 'border-[#303030] bg-[#f7f7f8]' : 'border-[#e8e8ed]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="metodo"
                            checked={metodoId === m.id}
                            onChange={() => setMetodoId(m.id)}
                            className="accent-[#303030]"
                          />
                          <span>
                            <b>{m.nombre}</b>
                            {m.descripcion && <span className="block text-[#6d7175]">{m.descripcion}</span>}
                          </span>
                        </span>
                        <b>{formatoPrecio(m.precio)}</b>
                      </label>
                    ))}
                  </div>
                )}
                <label className="mt-3 flex max-w-xs flex-col gap-1 text-[13px] font-semibold">
                  Cupón <span className="font-normal text-[#9aa0a6]">(opcional)</span>
                  <input
                    value={cupon}
                    onChange={(e) => setCupon(e.target.value)}
                    maxLength={60}
                    placeholder="Ej. BIENVENIDA10"
                    className="rounded-[10px] border border-dashed border-[#c9cccf] bg-white px-2.5 py-1.5 font-mono text-[13px] font-normal uppercase outline-none focus:border-[#303030]"
                  />
                </label>
              </section>
            </div>

            <aside className="h-fit rounded-md border border-[#e8e8ed] bg-white p-[18px] shadow-sm md:sticky md:top-4">
              <h2 className="m-0 mb-3 text-base font-bold">Resumen</h2>
              {lineas.map((l) => (
                <div key={l.varianteId} className="flex justify-between border-b border-[#e8e8ed] px-0 py-1.5 text-sm">
                  <span className="min-w-0 truncate">
                    {l.sku} <span className="text-[#9d9d9d]">× {l.cantidad}</span>
                  </span>
                  <span className="shrink-0 font-semibold">{formatoPrecio(l.total)}</span>
                </div>
              ))}
              <div className="flex justify-between px-0 py-1.5 text-sm">
                <span>Subtotal</span>
                <span className="font-semibold">{formatoPrecio(carrito?.subtotal ?? 0)}</span>
              </div>
              <p className="mt-1 text-[12px] text-[#6d7175]">Impuestos, envío y descuentos se calculan al continuar.</p>
              <button
                type="submit"
                disabled={procesando}
                className="mt-3 w-full rounded-[10px] bg-[#303030] px-4 py-2.5 text-[13px] font-bold text-white disabled:opacity-50"
              >
                {procesando ? 'Calculando…' : 'Continuar a la revisión'}
              </button>
            </aside>
          </form>
        )}

        {!cargando && lineas.length > 0 && paso === 'revision' && checkout && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_320px]">
            <section className="rounded-2xl border border-[#e8e8ed] bg-white p-5 shadow-sm">
              <h2 className="m-0 text-[15px] font-bold">Revisa tu pedido</h2>
              <dl className="mt-3 flex flex-col gap-2 text-[13px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6d7175]">Contacto</dt>
                  <dd className="m-0 text-right font-semibold">
                    {checkout.emailContacto ?? sesion?.email}
                    {checkout.telefonoContacto ? ` · ${checkout.telefonoContacto}` : ''}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6d7175]">Productos</dt>
                  <dd className="m-0 text-right font-semibold">
                    {lineas.reduce((n, l) => n + l.cantidad, 0)} ítems
                  </dd>
                </div>
                {checkout.notasCliente && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#6d7175]">Notas</dt>
                    <dd className="m-0 max-w-[60%] text-right">{checkout.notasCliente}</dd>
                  </div>
                )}
              </dl>
              <p className="mt-3 rounded-[10px] bg-[#f7f7f8] p-3 text-[12px] text-[#6d7175]">
                Totales congelados al crear esta revisión. Si algo cambió (precios o stock), te pediremos generarla de nuevo.
              </p>
            </section>
            <aside className="h-fit rounded-2xl border border-[#e8e8ed] bg-white p-5 shadow-sm md:sticky md:top-4">
              <dl className="m-0 flex flex-col gap-1.5 text-[13px]">
                <div className="flex justify-between">
                  <dt className="text-[#6d7175]">Subtotal</dt>
                  <dd className="m-0 font-semibold">{formatoPrecio(checkout.subtotal)}</dd>
                </div>
                {checkout.descuentoTotal > 0 && (
                  <div className="flex justify-between text-[#0d5926]">
                    <dt>Descuento</dt>
                    <dd className="m-0 font-semibold">−{formatoPrecio(checkout.descuentoTotal)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#6d7175]">Impuestos</dt>
                  <dd className="m-0 font-semibold">{formatoPrecio(checkout.impuestoTotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#6d7175]">Envío</dt>
                  <dd className="m-0 font-semibold">{formatoPrecio(checkout.envioTotal)}</dd>
                </div>
                <div className="mt-1 flex justify-between border-t border-[#e8e8ed] pt-2 text-[16px]">
                  <dt className="font-bold">Total</dt>
                  <dd className="m-0 font-extrabold">{formatoPrecio(checkout.total)}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={onConfirmar}
                disabled={procesando}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#1a1a1a] px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-black disabled:opacity-50"
              >
                {procesando ? <Loader2 size={16} className="animate-spin" /> : <Lock size={14} />}
                {procesando ? 'Procesando…' : 'Confirmar y pagar'}
              </button>
              <p className="mt-2 text-center text-[12px] text-[#6d7175]">
                Pago simulado (modo prueba, sin cargos reales).
              </p>
              <button
                type="button"
                onClick={() => {
                  setCheckout(null);
                  setPaso('datos');
                }}
                className="mt-1 w-full text-center text-[13px] font-semibold text-[#565d6d] hover:text-[#303030]"
              >
                ← Volver a los datos
              </button>
            </aside>
          </div>
        )}

        {!cargando && paso === 'exito' && pedido && (
          <section className="mx-auto my-10 max-w-[460px] text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#0d5926] text-[34px] font-bold text-white">
              ✓
            </div>
            <h1 className="m-0 mb-5 text-2xl font-extrabold">¡Gracias por tu compra!</h1>
            <p className="mb-[18px] text-[15px] leading-relaxed text-[#6d7175]">
              Tu pedido <strong>#{pedido.numeroPedido}</strong> fue registrado y está{' '}
              <strong>{etiquetaEstadoPedido(pedido.estado)}</strong>.
            </p>
            <div className="mb-[18px] flex flex-col gap-1.5 rounded-md border border-[#e8e8ed] bg-white p-4">
              <strong className="text-[15px]">Pedido en preparación</strong>
              <span className="text-[13px] leading-normal text-[#6d7175]">
                Te avisaremos por correo el avance de tu entrega.
              </span>
            </div>
            <div className="mb-[22px] flex justify-center gap-2 text-lg">
              <span>Total pagado</span>
              <strong>{formatoPrecio(pedido.total)}</strong>
            </div>
            <p className="mt-2 text-[12px] text-[#9d9d9d]">Pago simulado (modo prueba, sin cargos reales).</p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                to={`/t/${slug}`}
                className="rounded-[10px] bg-[#303030] px-5 py-2.5 text-sm font-bold text-white no-underline"
              >
                Seguir comprando
              </Link>
              <Link
                to={`/t/${slug}/pedidos`}
                className="rounded-[10px] border border-[#e1e3e5] bg-white px-5 py-2.5 text-sm font-bold text-[#303030] no-underline hover:bg-[#f6f6f7]"
              >
                Ver mis pedidos
              </Link>
            </div>
          </section>
        )}

        {error && paso !== 'cuenta' && (
          <p className="mx-auto mt-4 max-w-[880px] rounded-[10px] bg-[#fdeceb] p-3 text-[13px] font-semibold text-[#d72c0d]">
            {error}
          </p>
        )}
      </main>
    </div>
  );
}
