import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Send, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useStompSubscription } from '../../shared/hooks/useStompSubscription';
import { slugActivo } from '../../features/equipo/api';
import AdminShell from '../../shared/components/AdminShell';

interface Conversacion {
  id: number;
  tiendaId: number;
  clienteId: number;
  clienteNombre: string;
  clienteEmail: string;
  ultimoMensaje: string | null;
  noLeidos: number;
  actualizadoEn: string;
}

interface Mensaje {
  id: number;
  autorTipo: string;
  autorId: number;
  texto: string | null;
  tieneImagen: boolean;
  imagenMime: string | null;
  creadoEn: string;
  _imgUrl?: string;
}

/** Admin: chat con clientes del storefront. */
export default function ChatPage() {
  const { accessToken, restaurando } = useAuth();
  // Slug reactivo: si se cambia de tienda (otra pestaña o switcher), se actualiza.
  const [slug, setSlug] = useState<string | null>(slugActivo());
  useEffect(() => {
    function sync() { setSlug(slugActivo()); }
    window.addEventListener('storage', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);
  const [convs, setConvs] = useState<Conversacion[]>([]);
  const [activa, setActiva] = useState<number | null>(null);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState('');
  const [imagen, setImagen] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modo, setModo] = useState<'clientes' | 'plataforma'>('clientes');
  const [msgsPlat, setMsgsPlat] = useState<Mensaje[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  if (restaurando) return <p className="muted">Restaurando sesión…</p>;
  if (!accessToken) return <Navigate to="/login" replace />;
  if (!slug) {
    return (
      <AdminShell>
        <div className="card">
          <p className="m-0">Elige primero tu tienda en <a href="/tiendas">Mis tiendas</a>.</p>
        </div>
      </AdminShell>
    );
  }

  async function cargarConvs() {
    try {
      const r = await fetch('/api/tienda/chat/conversaciones', {
        headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug as string },
        credentials: 'include',
      });
      if (!r.ok) throw new Error(await r.text());
      setConvs((await r.json()) as Conversacion[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar');
    }
  }

  async function cargarMensajes(id: number) {
    try {
      const r = await fetch(`/api/tienda/chat/conversaciones/${id}/mensajes`, {
        headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug as string },
        credentials: 'include',
      });
      if (!r.ok) throw new Error(await r.text());
      const data = (await r.json()) as Mensaje[];
      // cargar imágenes como blob (endpoints autenticados)
      const conImg = await Promise.all(
        data.map(async (m) => {
          if (!m.tieneImagen) return m;
          try {
            const ir = await fetch(`/api/tienda/chat/mensajes/${m.id}/imagen`, {
              headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug as string },
              credentials: 'include',
            });
            if (!ir.ok) return m;
            const blob = await ir.blob();
            return { ...m, _imgUrl: URL.createObjectURL(blob) };
          } catch {
            return m;
          }
        }),
      );
      setMensajes(conImg as Mensaje[]);
      await fetch(`/api/tienda/chat/conversaciones/${id}/leer`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug as string },
        credentials: 'include',
      }).catch(() => {});
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar');
    }
  }

  useEffect(() => {
    void cargarConvs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, slug]);

  async function cargarPlat() {
    if (!accessToken || !slug) return;
    try {
      const r = await fetch('/api/tienda/platform-chat/mensajes', {
        headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
        credentials: 'include',
      });
      if (!r.ok) throw new Error(await r.text());
      const data = (await r.json()) as Mensaje[];
      const conImg = await Promise.all(
        data.map(async (m) => {
          if (!m.tieneImagen) return m;
          try {
            const ir = await fetch(`/api/tienda/platform-chat/mensajes/${m.id}/imagen`, {
              headers: { Authorization: `Bearer ${accessToken}`, 'X-Tienda-Slug': slug },
              credentials: 'include',
            });
            if (!ir.ok) return m;
            const blob = await ir.blob();
            return { ...m, _imgUrl: URL.createObjectURL(blob) };
          } catch { return m; }
        }),
      );
      setMsgsPlat(conImg as Mensaje[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar');
    }
  }

  useEffect(() => {
    if (activa != null) void cargarMensajes(activa);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activa]);

  useEffect(() => {
    if (modo === 'plataforma') void cargarPlat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo, accessToken, slug]);

  useStompSubscription(modo === 'plataforma' && slug ? `/topic/platform-chat/${slug}` : null, accessToken, (payload: any) => {
    setMsgsPlat((prev) => {
      if (prev.some((m) => m.id === payload.id)) return prev;
      return [...prev, payload as Mensaje];
    });
  });

  // customer chat realtime
  useStompSubscription(modo === 'clientes' && activa != null && slug ? `/topic/chat-cliente/${slug}` : null, accessToken, (payload: any) => {
    // Actualiza el preview del último mensaje en la lista (estilo WhatsApp),
    // aunque la conversación no esté abierta.
    setConvs((prev) =>
      prev.map((c) =>
        c.id === payload.conversacionId
          ? { ...c, ultimoMensaje: payload.texto ?? (payload.tieneImagen ? '[imagen]' : c.ultimoMensaje) }
          : c,
      ),
    );
    if (payload.conversacionId !== activa) return;
    setMensajes((prev) => {
      if (prev.some((m) => m.id === payload.id)) return prev;
      return [...prev, payload as Mensaje];
    });
  });

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [mensajes]);
  // Auto-scroll en el chat con la plataforma también.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [msgsPlat]);

  async function enviar() {
    if (!activa || enviando) return;
    if (!texto.trim() && !imagen) return;
    setEnviando(true);
    setError(null);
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
      const r = await fetch(`/api/tienda/chat/conversaciones/${activa}/mensajes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          'X-Tienda-Slug': slug as string,
        },
        credentials: 'include',
        body: JSON.stringify({ texto: texto.trim() || null, imagenBase64, imagenMime }),
      });
      if (!r.ok) throw new Error(await r.text());
      setTexto('');
      setImagen(null);
      if (fileRef.current) fileRef.current.value = '';
      await cargarMensajes(activa);
      await cargarConvs();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar');
    } finally {
      setEnviando(false);
    }
  }

  async function enviarPlat() {
    if (enviando) return;
    if (!texto.trim() && !imagen) return;
    setEnviando(true);
    setError(null);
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
      const r = await fetch('/api/tienda/platform-chat/mensajes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          'X-Tienda-Slug': slug as string,
        },
        credentials: 'include',
        body: JSON.stringify({ texto: texto.trim() || null, imagenBase64, imagenMime }),
      });
      if (!r.ok) throw new Error(await r.text());
      setTexto('');
      setImagen(null);
      if (fileRef.current) fileRef.current.value = '';
      await cargarPlat();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar');
    } finally {
      setEnviando(false);
    }
  }

  const convActiva = convs.find((c) => c.id === activa);

  return (
    <AdminShell>
      <div className="page-head" style={{ flexWrap: 'wrap' }}>
        <div className="min-w-0">
          <h2 className="m-0">Chat con clientes</h2>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            Conversaciones iniciadas desde tu vitrina · Tienda activa: <b>{slug}</b>
          </p>
        </div>
        <span className="badge whitespace-nowrap" style={{ width: 'auto' }}>
          {convs.length} {convs.length === 1 ? 'conversación' : 'conversaciones'}
        </span>
      </div>

      {error && <p className="banner banner-error">{error}</p>}

      <div className="mb-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setModo('clientes')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${modo === 'clientes' ? 'bg-[#0d5926] text-white' : 'border border-[#e1e3e5] bg-white text-[#6d7175]'}`}
        >
          Chat con clientes
        </button>
        <button
          type="button"
          onClick={() => setModo('plataforma')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${modo === 'plataforma' ? 'bg-[#0d5926] text-white' : 'border border-[#e1e3e5] bg-white text-[#6d7175]'}`}
        >
          Chat con plataforma
        </button>
      </div>

      {modo === 'plataforma' ? (
        <div className="card" style={{ margin: 0, display: 'flex', flexDirection: 'column', height: 560 }}>
          <div className="border-b border-[#e1e3e5] pb-3">
            <h3 className="m-0 text-[14px] font-bold text-[#202223]">Chat con el admin de la plataforma</h3>
            <p className="muted small m-0">Soporte global · Tienda activa: {slug}</p>
          </div>
          <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto py-3">
            {msgsPlat.map((m) => (
              <div key={m.id} className={`flex ${m.autorTipo === 'platform_admin' ? 'justify-start' : 'justify-end'}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-2 text-xs ${
                    m.autorTipo === 'platform_admin'
                      ? 'bg-[#f6f6f7] text-[#202223]'
                      : 'bg-[#0d5926] text-white'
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
                  <p className={`m-0 mt-1 text-[10px] ${m.autorTipo === 'platform_admin' ? 'text-[#6d7175]' : 'text-white/70'}`}>
                    {new Date(m.creadoEn).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-[#e1e3e5] pt-3">
            {imagen && (
              <div className="mb-2 flex items-center gap-2">
                <img src={URL.createObjectURL(imagen)} alt="" className="h-12 w-12 rounded-lg object-cover" />
                <button type="button" onClick={() => { setImagen(null); if (fileRef.current) fileRef.current.value = ''; }} className="text-xs font-semibold text-[#d72c0d]">
                  Quitar
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#e1e3e5] bg-white text-[#6d7175] hover:bg-[#f6f6f7]" title="Adjuntar imagen">
                <ImageIcon className="h-4 w-4" />
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setImagen(e.target.files?.[0] ?? null)} />
              <input
                type="text"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void enviarPlat(); } }}
                placeholder="Escribe un mensaje a la plataforma…"
                className="min-w-0 flex-1 rounded-lg border border-[#e1e3e5] bg-[#f6f6f7] px-3 py-2 text-xs text-[#202223] outline-none focus:border-[#0d5926]"
              />
              <button type="button" onClick={() => void enviarPlat()} disabled={enviando || (!texto.trim() && !imagen)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#0d5926] text-white transition hover:bg-[#0a461e] disabled:opacity-50">
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Lista de conversaciones: en móvil se oculta al abrir una */}
        <aside className={`lg:col-span-4 ${activa != null ? 'hidden lg:block' : ''}`}>
          <div className="card" style={{ margin: 0, maxHeight: 560, overflowY: 'auto' }}>
            {convs.length === 0 && <p className="muted">Aún no hay conversaciones.</p>}
            <ul className="m-0 list-none space-y-2 p-0">
              {convs.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setActiva(c.id)}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      activa === c.id
                        ? 'border-[#0d5926] bg-[#f0f7f2]'
                        : 'border-[#e1e3e5] bg-white hover:bg-[#fafafa]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-bold text-[#202223]">{c.clienteNombre || c.clienteEmail}</span>
                      {c.noLeidos > 0 && (
                        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0d5926] px-1.5 text-[10px] font-bold text-white">
                          {c.noLeidos}
                        </span>
                      )}
                    </div>
                    <p className="m-0 mt-0.5 truncate text-[11px] text-[#6d7175]">{c.clienteEmail}</p>
                    {c.ultimoMensaje && (
                      <p className="m-0 mt-1 truncate text-[11px] text-[#6d7175]">{c.ultimoMensaje}</p>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Conversación activa: en móvil ocupa la pantalla con botón Atrás */}
        <section className={`lg:col-span-8 ${activa == null ? 'hidden lg:block' : ''}`}>
          <div className="card" style={{ margin: 0, display: 'flex', flexDirection: 'column', height: 560 }}>
            {!activa ? (
              <p className="muted">Selecciona una conversación.</p>
            ) : (
              <>
                <div className="border-b border-[#e1e3e5] pb-3">
                  <button
                    type="button"
                    onClick={() => setActiva(null)}
                    className="mb-2 inline-flex items-center gap-1 rounded-lg border border-[#e1e3e5] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#6d7175] lg:hidden"
                  >
                    ← Conversaciones
                  </button>
                  <h3 className="m-0 text-[14px] font-bold text-[#202223]">{convActiva?.clienteNombre}</h3>
                  <p className="muted small m-0">{convActiva?.clienteEmail}</p>
                </div>
                <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto py-3">
                  {mensajes.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.autorTipo === 'admin' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl px-3 py-2 text-xs ${
                          m.autorTipo === 'admin'
                            ? 'bg-[#0d5926] text-white'
                            : 'bg-[#f6f6f7] text-[#202223]'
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
                        <p className={`m-0 mt-1 text-[10px] ${m.autorTipo === 'admin' ? 'text-white/70' : 'text-[#6d7175]'}`}>
                          {new Date(m.creadoEn).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#e1e3e5] pt-3">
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
                      <ImageIcon className="h-4 w-4" />
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => setImagen(e.target.files?.[0] ?? null)}
                    />
                    <input
                      type="text"
                      value={texto}
                      onChange={(e) => setTexto(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void enviar(); } }}
                      placeholder="Escribe un mensaje…"
                      className="min-w-0 flex-1 rounded-lg border border-[#e1e3e5] bg-[#f6f6f7] px-3 py-2 text-xs text-[#202223] outline-none focus:border-[#0d5926]"
                    />
                    <button
                      type="button"
                      onClick={() => void enviar()}
                      disabled={enviando || (!texto.trim() && !imagen)}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#0d5926] text-white transition hover:bg-[#0a461e] disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
      )}
    </AdminShell>
  );
}
