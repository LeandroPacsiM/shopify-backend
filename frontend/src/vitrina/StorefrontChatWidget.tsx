import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageCircle, Send, X } from 'lucide-react';
import { useCliente } from '../features/cliente/ClienteAuthContext';
import { useStompSubscription } from '../shared/hooks/useStompSubscription';

interface Mensaje {
  id: number;
  autorTipo: 'cliente' | 'admin';
  autorId: number;
  texto: string | null;
  tieneImagen: boolean;
  imagenMime: string | null;
  creadoEn: string;
  _imgUrl?: string;
}

/** Widget de chat flotante del storefront (consultas al administrador).
 * Tiempo real por STOMP (sala de SU conversación) incluso con el chat
 * minimizado: si la tienda responde, el botón muestra el número de
 * mensajes sin leer. Solo texto.
 * `encimaTabs`: en Gummi hay tabs fijos abajo en móvil; el botón y el
 * panel se elevan para no taparlos. */
export default function StorefrontChatWidget({ encimaTabs = false }: { encimaTabs?: boolean }) {
  const { slug = '' } = useParams();
  const { sesion } = useCliente();
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversacionId, setConversacionId] = useState<number | null>(null);
  const [noLeidos, setNoLeidos] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const claveVisto = `chat-visto-${slug}`;

  function ultimoVisto(): number {
    try {
      return Number(localStorage.getItem(claveVisto) ?? 0) || 0;
    } catch {
      return 0;
    }
  }

  function contarNoLeidos(lista: Mensaje[]): number {
    const visto = ultimoVisto();
    return lista.filter((m) => m.autorTipo === 'admin' && m.id > visto).length;
  }

  function marcarVistos(lista: Mensaje[]): void {
    const max = lista.reduce((m, x) => Math.max(m, x.id), 0);
    try {
      localStorage.setItem(claveVisto, String(max));
    } catch {
      /* sin storage */
    }
    setNoLeidos(0);
  }

  async function cargar(): Promise<Mensaje[]> {
    if (!sesion) return [];
    const r = await fetch(`/api/storefront/${slug}/chat/mensajes`, {
      headers: { Authorization: `Bearer ${sesion.accessToken}`, 'X-Tienda-Slug': slug },
      credentials: 'include',
    });
    if (!r.ok) throw new Error(await r.text());
    return (await r.json()) as Mensaje[];
  }

  async function cargarConversacion(): Promise<number | null> {
    if (!sesion) return null;
    try {
      const r = await fetch(`/api/storefront/${slug}/chat/conversacion`, {
        headers: { Authorization: `Bearer ${sesion.accessToken}`, 'X-Tienda-Slug': slug },
        credentials: 'include',
      });
      if (!r.ok) return null;
      const data = (await r.json()) as { id: number };
      return data.id;
    } catch {
      return null;
    }
  }

  // Al cargar la vitrina con sesión: mensajes + conversación + contador.
  useEffect(() => {
    if (!sesion) {
      setMensajes([]);
      setConversacionId(null);
      setNoLeidos(0);
      return;
    }
    void (async () => {
      try {
        const data = await cargar();
        setMensajes(data);
        setNoLeidos(contarNoLeidos(data));
      } catch {
        setError('No se pudo cargar');
      }
      const id = await cargarConversacion();
      if (id) setConversacionId(id);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion, slug]);

  // Tiempo real: la sala vive SIEMPRE (aunque el chat esté minimizado).
  useStompSubscription(
    sesion && conversacionId ? `/topic/chat/${conversacionId}` : null,
    sesion?.accessToken ?? null,
    (payload: any) => {
      setMensajes((prev) => {
        if (prev.some((m) => m.id === payload.id)) return prev;
        return [...prev, payload as Mensaje];
      });
      if (!abierto && payload.autorTipo === 'admin') {
        setNoLeidos((n) => n + 1);
      }
    },
  );

  // Al abrir: todo queda visto.
  useEffect(() => {
    if (abierto) {
      marcarVistos(mensajes);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [mensajes, abierto]);

  async function enviar() {
    if (enviando || !sesion) return;
    if (!texto.trim()) return;
    setEnviando(true);
    setError(null);
    try {
      const r = await fetch(`/api/storefront/${slug}/chat/mensajes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sesion.accessToken}`,
          'X-Tienda-Slug': slug,
        },
        credentials: 'include',
        body: JSON.stringify({ texto: texto.trim(), imagenBase64: undefined, imagenMime: undefined }),
      });
      if (!r.ok) throw new Error(await r.text());
      const m = (await r.json()) as Mensaje;
      // El push por WS suele llegar primero; evita duplicados.
      setMensajes((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      marcarVistos([...mensajes, m]);
      setTexto('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      {/* Botón flotante con contador de mensajes sin leer (minimizado) */}
      <div className={`fixed right-4 z-50 min-[861px]:right-5 ${encimaTabs ? 'bottom-[84px] min-[861px]:bottom-5' : 'bottom-5'}`}>
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          className="relative grid h-[52px] w-[52px] place-items-center rounded-full bg-[#1e3a2f] text-white shadow-lg transition hover:brightness-110"
          aria-label="Chat con la tienda"
        >
          {abierto ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
          {!abierto && noLeidos > 0 && (
            <span
              className="pointer-events-none absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-[#d72c0d] px-1 text-[11px] font-bold text-white"
              aria-label={`${noLeidos} mensajes sin leer`}
            >
              {noLeidos > 99 ? '99+' : noLeidos}
            </span>
          )}
        </button>
      </div>

      {abierto && (
        <div className={`fixed z-50 flex h-[420px] max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-[#e1e3e5] bg-white shadow-2xl inset-x-4 min-[480px]:inset-x-auto min-[480px]:right-4 min-[480px]:w-[340px] min-[861px]:right-5 ${encimaTabs ? 'bottom-[152px] min-[861px]:bottom-20' : 'bottom-20'}`}>
          <div className="border-b border-[#e1e3e5] bg-[#f6f6f7] px-4 py-3">
            <p className="m-0 text-sm font-bold text-[#202223]">Chat con la tienda</p>
            <p className="m-0 text-[11px] text-[#6d7175]">Te respondemos a la brevedad.</p>
          </div>
          {!sesion ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="text-xs text-[#6d7175]">Inicia sesión para chatear con la tienda.</p>
              <Link to={`/t/${slug}/cuenta`} className="rounded-lg bg-[#0d5926] px-4 py-2 text-xs font-semibold text-white no-underline">
                Entrar a mi cuenta
              </Link>
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto p-3">
                {error && <p className="text-xs font-semibold text-[#d72c0d]">{error}</p>}
                {mensajes.length === 0 && !error && (
                  <p className="text-xs text-[#6d7175]">Inicia la conversación escribiendo un mensaje.</p>
                )}
                {mensajes.map((m) => (
                  <div key={m.id} className={`flex ${m.autorTipo === 'cliente' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs ${
                        m.autorTipo === 'cliente' ? 'bg-[#0d5926] text-white' : 'bg-[#f6f6f7] text-[#202223]'
                      }`}
                    >
                      {m.texto && <p className="m-0 whitespace-pre-wrap">{m.texto}</p>}
                      {m.tieneImagen && <p className="m-0 mt-1 text-[10px] italic text-[#9d9d9d]">[imagen]</p>}
                      <p className={`m-0 mt-1 text-[9px] ${m.autorTipo === 'cliente' ? 'text-white/70' : 'text-[#6d7175]'}`}>
                        {new Date(m.creadoEn).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#e1e3e5] p-2">
                <div className="flex items-center gap-2">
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
                    disabled={enviando || !texto.trim()}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0d5926] text-white transition hover:bg-[#0a461e] disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
