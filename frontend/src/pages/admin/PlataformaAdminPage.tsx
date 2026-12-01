import { useEffect, useRef, useState } from 'react';
import { useStompSubscription } from '../../shared/hooks/useStompSubscription';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import * as api from '../../features/platformAdmin/api';
import type { DashboardKpis, FichaStoreowner, PlatformChatConversacion, PlatformChatMensaje, Plan, StoreownerRow } from '../../features/platformAdmin/api';

const TOKENS = {
  bg: '#f6f6f7', card: '#ffffff', text: '#202223', muted: '#6d7175',
  primary: '#0d5926', danger: '#d72c0d', border: '#e1e3e5',
};

type Tab = 'resumen' | 'storeowners' | 'planes' | 'chat';

export default function PlataformaAdminPage() {
  const { accessToken, roles, restaurando, salir } = useAuth();
  const nav = useNavigate();
  const esAdmin = roles.includes('admin');
  const [tab, setTab] = useState<Tab>('resumen');

  if (restaurando) return null;
  if (!accessToken) return <Navigate to="/login" replace />;
  if (!esAdmin) return <Navigate to="/tienda" replace />;

  async function onSalir() {
    await salir();
    nav('/login', { replace: true });
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: TOKENS.bg, fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Sidebar */}
      <aside style={{ width: 240, background: '#1a1a1a', color: '#b5b5b5', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: 20, color: '#fff', fontWeight: 700, fontSize: 16 }}>Plataforma</div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '0 12px' }}>
          {([
            ['resumen', 'Dashboard'],
            ['storeowners', 'Storeowners'],
            ['planes', 'Planes y precios'],
            ['chat', 'Chat con storeowners'],
          ] as [Tab, string][]).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)}
              style={{
                textAlign: 'left', padding: '10px 12px', borderRadius: 8, border: 'none', cursor: 'pointer',
                background: tab === k ? TOKENS.primary : 'transparent',
                color: tab === k ? '#fff' : '#b5b5b5', fontSize: 13, fontWeight: 500,
              }}>{label}</button>
          ))}
        </nav>
        <div style={{ marginTop: 'auto', padding: 12 }}>
          <button onClick={onSalir} style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #333', background: 'transparent', color: '#b5b5b5', cursor: 'pointer', fontSize: 13 }}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, padding: 24, overflow: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <h1 style={{ margin: 0, fontSize: 20, color: TOKENS.text }}>Panel de plataforma</h1>
          <span style={{ fontSize: 11, background: '#cbf4c9', color: '#0e4a1f', padding: '2px 8px', borderRadius: 9999, fontWeight: 500 }}>
            Privacidad y aislamiento multitenant activo
          </span>
        </div>
        {tab === 'resumen' && <ResumenTab token={accessToken} />}
        {tab === 'storeowners' && <StoreownersTab token={accessToken} />}
        {tab === 'planes' && <PlanesTab token={accessToken} />}
        {tab === 'chat' && <ChatTab token={accessToken} />}
      </main>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div style={{ background: TOKENS.card, border: `1px solid ${TOKENS.border}`, borderRadius: 12, padding: 16 }}>{children}</div>;
}

function ResumenTab({ token }: { token: string }) {
  const [kpi, setKpi] = useState<DashboardKpis | null>(null);
  const [rows, setRows] = useState<StoreownerRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      try {
        const [k, r] = await Promise.all([api.dashboard(token), api.listarStoreowners(token)]);
        setKpi(k); setRows(r);
      } catch (e) { setErr(String(e)); }
    })();
  }, [token]);
  if (err) return <div style={{ color: TOKENS.danger }}>{err}</div>;
  if (!kpi) return <div>Cargando…</div>;
  const kpis = [
    { label: 'Storeowners activos', value: kpi.storeownersActivos },
    { label: 'Tiendas activas', value: kpi.tiendasActivas },
    { label: 'MRR (USD)', value: `$${Number(kpi.mrr).toFixed(2)}` },
    { label: 'Nuevas suscripciones (30d)', value: kpi.nuevasSuscripciones30d },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {kpis.map((k) => (
          <Card key={k.label}>
            <div style={{ fontSize: 12, color: TOKENS.muted }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: TOKENS.text, marginTop: 4 }}>{k.value}</div>
          </Card>
        ))}
      </div>
      <Card>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Últimas suscripciones</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ color: TOKENS.muted, textAlign: 'left' }}>
              <th style={{ padding: 8 }}>Tienda</th>
              <th style={{ padding: 8 }}>Storeowner</th>
              <th style={{ padding: 8 }}>Plan</th>
              <th style={{ padding: 8 }}>Estado</th>
              <th style={{ padding: 8 }}>MRR</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 8).map((r) => (
              <tr key={r.tiendaId} style={{ borderTop: `1px solid ${TOKENS.border}` }}>
                <td style={{ padding: 8 }}>{r.tiendaNombre}<div style={{ fontSize: 11, color: TOKENS.muted }}>{r.slug}</div></td>
                <td style={{ padding: 8 }}>{r.storeownerNombre} {r.storeownerApellido}<div style={{ fontSize: 11, color: TOKENS.muted }}>{r.storeownerEmail}</div></td>
                <td style={{ padding: 8 }}>{r.planTier}</td>
                <td style={{ padding: 8 }}>{r.estadoSuscripcion}</td>
                <td style={{ padding: 8 }}>${Number(r.mrr).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function StoreownersTab({ token }: { token: string }) {
  const [rows, setRows] = useState<StoreownerRow[]>([]);
  const [q, setQ] = useState('');
  const [plan, setPlan] = useState('');
  const [estado, setEstado] = useState('');
  const [ficha, setFicha] = useState<FichaStoreowner | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const cargar = async () => {
    try { setRows(await api.listarStoreowners(token, plan || undefined, estado || undefined, q || undefined)); }
    catch (e) { setErr(String(e)); }
  };
  useEffect(() => { cargar(); }, [token]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tienda o storeowner…" style={{ flex: 1, padding: 8, borderRadius: 8, border: `1px solid ${TOKENS.border}` }} />
        <select value={plan} onChange={(e) => setPlan(e.target.value)} style={{ padding: 8, borderRadius: 8, border: `1px solid ${TOKENS.border}` }}>
          <option value="">Todos los planes</option>
          <option value="basic">Basic</option>
          <option value="plus">Plus</option>
          <option value="advanced">Advanced</option>
          <option value="enterprise">Enterprise</option>
        </select>
        <select value={estado} onChange={(e) => setEstado(e.target.value)} style={{ padding: 8, borderRadius: 8, border: `1px solid ${TOKENS.border}` }}>
          <option value="">Todos los estados</option>
          <option value="activa">Activa</option>
          <option value="pendiente">Pendiente</option>
          <option value="vencida">Vencida</option>
          <option value="cancelada">Cancelada</option>
        </select>
        <button onClick={cargar} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: TOKENS.primary, color: '#fff', cursor: 'pointer' }}>Buscar</button>
      </div>
      {err && <div style={{ color: TOKENS.danger }}>{err}</div>}
      <Card>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ color: TOKENS.muted, textAlign: 'left' }}>
              <th style={{ padding: 8 }}>Tienda</th>
              <th style={{ padding: 8 }}>Storeowner</th>
              <th style={{ padding: 8 }}>Plan</th>
              <th style={{ padding: 8 }}>Estado</th>
              <th style={{ padding: 8 }}>MRR</th>
              <th style={{ padding: 8 }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.tiendaId} style={{ borderTop: `1px solid ${TOKENS.border}` }}>
                <td style={{ padding: 8 }}>{r.tiendaNombre}<div style={{ fontSize: 11, color: TOKENS.muted }}>{r.slug}</div></td>
                <td style={{ padding: 8 }}>{r.storeownerNombre} {r.storeownerApellido}<div style={{ fontSize: 11, color: TOKENS.muted }}>{r.storeownerEmail}</div></td>
                <td style={{ padding: 8 }}>{r.planTier}</td>
                <td style={{ padding: 8 }}>{r.estadoSuscripcion}</td>
                <td style={{ padding: 8 }}>${Number(r.mrr).toFixed(2)}</td>
                <td style={{ padding: 8 }}>
                  <button onClick={async () => setFicha(await api.fichaStoreowner(token, r.tiendaId))}
                    style={{ marginRight: 6, padding: '4px 8px', borderRadius: 6, border: `1px solid ${TOKENS.border}`, background: TOKENS.card, cursor: 'pointer', fontSize: 12 }}>Ver ficha</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {ficha && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setFicha(null)}>
          <div style={{ background: TOKENS.card, borderRadius: 12, padding: 20, width: 480, maxWidth: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 8px', fontSize: 16 }}>Ficha de cuenta — {ficha.tiendaNombre}</h2>
            <div style={{ fontSize: 11, background: '#ffea8a', color: '#5c3d00', padding: 8, borderRadius: 8, marginBottom: 12 }}>
              Privacidad: solo metadatos de facturación y plataforma. Datos operativos internos (productos, pedidos, inventario, clientes) están restringidos.
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
              <div><b>Storeowner:</b> {ficha.storeownerNombre} {ficha.storeownerApellido}</div>
              <div><b>Email:</b> {ficha.storeownerEmail}</div>
              <div><b>Slug:</b> {ficha.slug}</div>
              <div><b>Plan:</b> {ficha.planTier}</div>
              <div><b>Estado:</b> {ficha.estadoSuscripcion}</div>
              <div><b>MRR:</b> ${Number(ficha.mrr).toFixed(2)}</div>
              <div><b>Alta:</b> {ficha.fechaAlta ? new Date(ficha.fechaAlta).toLocaleDateString() : '—'}</div>
              <div><b>Próx. renovación:</b> {ficha.proximaRenovacion ? new Date(ficha.proximaRenovacion).toLocaleDateString() : '—'}</div>
            </div>
            <div style={{ marginTop: 12, textAlign: 'right' }}>
              <button onClick={() => setFicha(null)} style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: TOKENS.primary, color: '#fff', cursor: 'pointer' }}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PlanesTab({ token }: { token: string }) {
  const [planes, setPlanes] = useState<Plan[]>([]);
  const [edit, setEdit] = useState<Plan | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const cargar = async () => {
    try { setPlanes(await api.listarPlanes(token)); } catch (e) { setErr(String(e)); }
  };
  useEffect(() => { cargar(); }, [token]);
  const guardar = async () => {
    if (!edit) return;
    try {
      await api.actualizarPlan(token, edit.id, edit);
      setEdit(null); cargar();
    } catch (e) { setErr(String(e)); }
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {err && <div style={{ color: TOKENS.danger }}>{err}</div>}
      <div style={{ fontSize: 12, background: '#ffea8a', color: '#5c3d00', padding: 8, borderRadius: 8 }}>
        Los cambios aplican a nuevas suscripciones; las existentes mantienen su precio hasta renovación.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
        {planes.map((p) => (
          <Card key={p.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 600 }}>{p.nombre}</div>
              <span style={{ fontSize: 11, color: p.activo ? '#0e4a1f' : TOKENS.muted }}>{p.activo ? 'Activo' : 'Inactivo'}</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, margin: '8px 0' }}>${Number(p.precioMensual).toFixed(2)}<span style={{ fontSize: 12, fontWeight: 400, color: TOKENS.muted }}>/mes</span></div>
            <div style={{ fontSize: 12, color: TOKENS.muted }}>
              Productos: {p.limiteProductos ?? '∞'} · Staff: {p.limiteStaff ?? '∞'} · Storage: {p.almacenamientoGb ?? '∞'} GB
            </div>
            <div style={{ fontSize: 12, color: TOKENS.muted, marginTop: 4 }}>{p.features}</div>
            <button onClick={() => setEdit({ ...p })} style={{ marginTop: 10, padding: '6px 12px', borderRadius: 8, border: `1px solid ${TOKENS.border}`, background: TOKENS.card, cursor: 'pointer', fontSize: 12 }}>Editar plan</button>
          </Card>
        ))}
      </div>
      {edit && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setEdit(null)}>
          <div style={{ background: TOKENS.card, borderRadius: 12, padding: 20, width: 480, maxWidth: '90vw' }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>Editar plan — {edit.nombre}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <label>Nombre <input value={edit.nombre} onChange={(e) => setEdit({ ...edit, nombre: e.target.value })} style={{ width: '100%', padding: 6, borderRadius: 6, border: `1px solid ${TOKENS.border}` }} /></label>
              <label>Precio mensual <input type="number" value={edit.precioMensual} onChange={(e) => setEdit({ ...edit, precioMensual: Number(e.target.value) })} style={{ width: '100%', padding: 6, borderRadius: 6, border: `1px solid ${TOKENS.border}` }} /></label>
              <label>Precio anual <input type="number" value={edit.precioAnual} onChange={(e) => setEdit({ ...edit, precioAnual: Number(e.target.value) })} style={{ width: '100%', padding: 6, borderRadius: 6, border: `1px solid ${TOKENS.border}` }} /></label>
              <label>Límite productos <input type="number" value={edit.limiteProductos ?? ''} onChange={(e) => setEdit({ ...edit, limiteProductos: e.target.value === '' ? null : Number(e.target.value) })} style={{ width: '100%', padding: 6, borderRadius: 6, border: `1px solid ${TOKENS.border}` }} /></label>
              <label>Límite staff <input type="number" value={edit.limiteStaff ?? ''} onChange={(e) => setEdit({ ...edit, limiteStaff: e.target.value === '' ? null : Number(e.target.value) })} style={{ width: '100%', padding: 6, borderRadius: 6, border: `1px solid ${TOKENS.border}` }} /></label>
              <label>Storage GB <input type="number" value={edit.almacenamientoGb ?? ''} onChange={(e) => setEdit({ ...edit, almacenamientoGb: e.target.value === '' ? null : Number(e.target.value) })} style={{ width: '100%', padding: 6, borderRadius: 6, border: `1px solid ${TOKENS.border}` }} /></label>
              <label>Features <textarea value={edit.features ?? ''} onChange={(e) => setEdit({ ...edit, features: e.target.value })} style={{ width: '100%', padding: 6, borderRadius: 6, border: `1px solid ${TOKENS.border}` }} /></label>
              <label><input type="checkbox" checked={edit.activo} onChange={(e) => setEdit({ ...edit, activo: e.target.checked })} /> Activo</label>
            </div>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={() => setEdit(null)} style={{ padding: '6px 12px', borderRadius: 8, border: `1px solid ${TOKENS.border}`, background: TOKENS.card, cursor: 'pointer' }}>Cancelar</button>
              <button onClick={guardar} style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: TOKENS.primary, color: '#fff', cursor: 'pointer' }}>Guardar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChatTab({ token }: { token: string }) {
  const [convs, setConvs] = useState<PlatformChatConversacion[]>([]);
  const [sel, setSel] = useState<PlatformChatConversacion | null>(null);
  const [msgs, setMsgs] = useState<PlatformChatMensaje[]>([]);
  const [texto, setTexto] = useState('');
  const [imagen, setImagen] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const cargarImagen = async (id: number) => {
    try {
      const r = await fetch(`/api/ops/chat/mensajes/${id}/imagen`, {
        headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
      });
      if (!r.ok) return;
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      setMsgs((prev) => prev.map((m) => (m.id === id ? { ...m, _imgUrl: url } : m)));
    } catch { /* ignore */ }
  };

  const cargarConvs = async () => {
    try { setConvs(await api.listarConversaciones(token)); } catch (e) { setErr(String(e)); }
  };

  const abrir = async (c: PlatformChatConversacion) => {
    setSel(c);
    try {
      const m = await api.listarMensajes(token, c.id);
      const conImg = await Promise.all(
        m.map(async (msg) => {
          if (!msg.tieneImagen) return msg;
          try {
            const r = await fetch(`/api/ops/chat/mensajes/${msg.id}/imagen`, {
              headers: { Authorization: `Bearer ${token}` }, credentials: 'include',
            });
            if (!r.ok) return msg;
            const blob = await r.blob();
            return { ...msg, _imgUrl: URL.createObjectURL(blob) };
          } catch { return msg; }
        }),
      );
      setMsgs(conImg);
      await api.marcarLeidos(token, c.id);
    } catch (e) { setErr(String(e)); }
  };

  useStompSubscription(sel ? `/topic/platform-chat/${sel.tiendaSlug}` : null, token, (payload: any) => {
    setMsgs((prev) => {
      if (prev.some((m) => m.id === payload.id)) return prev;
      return [...prev, payload as PlatformChatMensaje];
    });
    if (payload.tieneImagen) void cargarImagen(payload.id);
    void cargarConvs();
  });
  useStompSubscription('/topic/platform-chat', token, () => { void cargarConvs(); });

  useEffect(() => { cargarConvs(); }, [token]);

  const enviar = async () => {
    if (!sel || enviando) return;
    if (!texto.trim() && !imagen) return;
    setEnviando(true);
    setErr(null);
    try {
      let imagenBase64: string | undefined;
      let imagenMime: string | undefined;
      if (imagen) {
        imagenBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = String(reader.result || '');
            const idx = res.indexOf(',');
            resolve(idx >= 0 ? res.slice(idx + 1) : res);
          };
          reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
          reader.readAsDataURL(imagen);
        });
        imagenMime = imagen.type;
      }
      await api.enviarMensaje(token, sel.tiendaId, sel.storeownerUsuarioId, {
        texto: texto.trim() || undefined, imagenBase64, imagenMime,
      });
      setTexto('');
      setImagen(null);
      if (fileRef.current) fileRef.current.value = '';
      await abrir(sel);
      await cargarConvs();
    } catch (e) { setErr(String(e)); }
    finally { setEnviando(false); }
  };

  return (
    <div className="flex gap-3" style={{ height: 'calc(100vh - 120px)' }}>
      {/* Lista de conversaciones */}
      <div className="w-[340px] bg-white border border-[#e1e3e5] rounded-xl flex flex-col">
        <div className="px-3 py-2.5 border-b border-[#e1e3e5] font-semibold text-sm">Conversaciones</div>
        <div className="flex-1 overflow-auto">
          {convs.length === 0 && <p className="muted p-3">Aún no hay conversaciones.</p>}
          <ul className="m-0 list-none p-0">
            {convs.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => abrir(c)}
                  className={`w-full text-left px-3 py-2.5 border-b border-[#e1e3e5] transition-colors ${sel?.id === c.id ? 'bg-[#f0f7f2]' : 'hover:bg-[#fafafa]'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-bold text-[#202223]">{c.tiendaNombre}</span>
                    {c.noLeidos > 0 && (
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0d5926] px-1.5 text-[10px] font-bold text-white">
                        {c.noLeidos}
                      </span>
                    )}
                  </div>
                  <p className="m-0 mt-0.5 truncate text-[11px] text-[#6d7175]">{c.storeownerNombre} · {c.storeownerEmail}</p>
                  {c.ultimoMensaje && (
                    <p className="m-0 mt-1 truncate text-[11px] text-[#6d7175]">{c.ultimoMensaje}</p>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Conversación activa */}
      <div className="flex-1 bg-white border border-[#e1e3e5] rounded-xl flex flex-col">
        {!sel ? (
          <div className="m-auto text-[#6d7175]">Selecciona una conversación</div>
        ) : (
          <>
            <div className="px-3 py-2.5 border-b border-[#e1e3e5]">
              <h3 className="m-0 text-[14px] font-bold text-[#202223]">{sel.tiendaNombre}</h3>
              <p className="muted small m-0">{sel.storeownerNombre} · Plan {sel.tiendaSlug}</p>
            </div>
            <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto p-3">
              {msgs.map((m) => (
                <div key={m.id} className={`flex ${m.autorTipo === 'platform_admin' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-3 py-2 text-[13px] ${
                      m.autorTipo === 'platform_admin' ? 'bg-[#0d5926] text-white' : 'bg-[#f6f6f7] text-[#202223]'
                    }`}
                  >
                    {m.texto && <p className="m-0 whitespace-pre-wrap">{m.texto}</p>}
                    {m.tieneImagen && m._imgUrl && (
                      <img
                        src={m._imgUrl}
                        alt=""
                        className="mt-1 max-h-40 rounded-lg"
                        loading="lazy"
                        onLoad={() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }}
                      />
                    )}
                    {m.tieneImagen && !m._imgUrl && (
                      <div className="text-[11px] mt-1 opacity-80">[imagen]</div>
                    )}
                    <p className={`m-0 mt-1 text-[10px] ${m.autorTipo === 'platform_admin' ? 'text-white/70' : 'text-[#6d7175]'}`}>
                      {new Date(m.creadoEn).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-[#e1e3e5] p-3">
              {imagen && (
                <div className="mb-2 flex items-center gap-2">
                  <img src={URL.createObjectURL(imagen)} alt="" className="h-12 w-12 rounded-lg object-cover" />
                  <button
                    type="button"
                    onClick={() => { setImagen(null); if (fileRef.current) fileRef.current.value = ''; }}
                    className="text-xs font-semibold text-[#d72c0d]"
                  >
                    Quitar
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#e1e3e5] bg-white text-[#6d7175] hover:bg-[#f6f6f7]"
                  title="Adjuntar imagen"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setImagen(e.target.files?.[0] ?? null)}
                />
                <textarea
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void enviar(); } }}
                  placeholder="Escribe un mensaje…"
                  rows={2}
                  className="min-w-0 flex-1 resize-none rounded-lg border border-[#e1e3e5] bg-[#f6f6f7] px-3 py-2 text-xs text-[#202223] outline-none focus:border-[#0d5926]"
                />
                <button
                  type="button"
                  onClick={() => void enviar()}
                  disabled={enviando || (!texto.trim() && !imagen)}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#0d5926] text-white transition hover:bg-[#0a461e] disabled:opacity-50"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
                </button>
              </div>
            </div>
          </>
        )}
        {err && <div className="text-[#d72c0d] p-2 text-xs">{err}</div>}
      </div>
    </div>
  );
}