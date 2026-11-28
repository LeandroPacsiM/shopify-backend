import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageCircle, Send, Image as ImageIcon, X } from 'lucide-react';
import { useCliente } from '../features/cliente/ClienteAuthContext';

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

/** Widget de chat flotante del storefront (consultas al administrador). */
export default function StorefrontChatWidget() {
  const { slug = '' } = useParams();
  const { sesion } = useCliente();
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState('');
  const [imagen, setImagen] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  async function cargar() {
    if (!sesion) return;
    try {
      const r = await fetch(`/api/storefront/${slug}/chat/mensajes`, {
        headers: { Authorization: `Bearer ${sesion.accessToken}`, 'X-Tienda-Slug': slug },
        credentials: 'include',
      });
      if (!r.ok) throw new Error(await r.text());
      const data = (await r.json()) as Mensaje[];
      const conImg = await Promise.all(
        data.map(async (m) => {
          if (!m.tieneImagen) return m;
          try {
            const ir = await fetch(`/api/storefront/${slug}/chat/mensajes/${m.id}/imagen`, {
              headers: { Authorization: `Bearer ${sesion.accessToken}`, 'X-Tienda-Slug': slug },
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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar');
    }
  }

  useEffect(() => {
    if (abierto) void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, sesion]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [mensajes, abierto]);

  async function enviar() {
    if (enviando || !sesion) return;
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
      const r = await fetch(`/api/storefront/${slug}/chat/mensajes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sesion.accessToken}`,
          'X-Tienda-Slug': slug,
        },
        credentials: 'include',
        body: JSON.stringify({ texto: texto.trim() || null, imagenBase64, imagenMime }),
      });
      if (!r.ok) throw new Error(await r.text());
      setTexto('');
      setImagen(null);
      if (fileRef.current) fileRef.current.value = '';
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      {/* Botón flotante */}
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="fixed bottom-5 right-5 z-50 grid h-12 w-12 place-items-center rounded-full bg-[#0d5926] text-white shadow-lg transition hover:bg-[#0a461e]"
        aria-label="Chat con la tienda"
      >
        {abierto ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>

      {abierto && (
        <div className="fixed bottom-20 right-5 z-50 flex h-[420px] w-[340px] flex-col overflow-hidden rounded-2xl border border-[#e1e3e5] bg-white shadow-2xl">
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
                      {m.tieneImagen && m._imgUrl && (
                        <img src={m._imgUrl} alt="" className="mt-1 max-h-32 rounded-lg" loading="lazy" />
                      )}
                      <p className={`m-0 mt-1 text-[9px] ${m.autorTipo === 'cliente' ? 'text-white/70' : 'text-[#6d7175]'}`}>
                        {new Date(m.creadoEn).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#e1e3e5] p-2">
                {imagen && (
                  <div className="mb-2 flex items-center gap-2">
                    <img src={URL.createObjectURL(imagen)} alt="" className="h-10 w-10 rounded-lg object-cover" />
                    <button type="button" onClick={() => { setImagen(null); if (fileRef.current) fileRef.current.value = ''; }} className="text-xs font-semibold text-[#d72c0d]">
                      Quitar
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#e1e3e5] bg-white text-[#6d7175] hover:bg-[#f6f6f7]"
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
