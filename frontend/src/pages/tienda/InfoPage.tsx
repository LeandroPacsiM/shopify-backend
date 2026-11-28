import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  AtSign,
  ChevronDown,
  Clock,
  Globe,
  Mail,
  MessageCircle,
} from 'lucide-react';
import { listarMetodos, type MetodoEnvioAdmin } from '../../features/envios/api';
import { useVitrinaCtx } from '../../vitrina/VitrinaContext';
import { acentoDe } from '../../vitrina/gummi/tipos';
import type { VitrinaTienda } from '../../vitrina/gummi/tipos';

/** Páginas informativas de la tienda (nosotros/contacto/envíos/devoluciones).
 * Título, subtítulo y texto salen del tema editado en Temas (gummi o índice)
 * con fallback genérico. Los canales de contacto son editables por el dueño;
 * los métodos de envío son reales. */
const CONTENIDO: Record<string, { titulo: string; texto: string }> = {
  nosotros: {
    titulo: 'Nosotros',
    texto:
      'Somos una tienda local: elegimos cada producto pensando en ti. Gracias por apoyar el comercio de tu ciudad.',
  },
  contacto: {
    titulo: 'Contacto',
    texto:
      '¿Dudas con un pedido o un producto? Escríbenos por cualquiera de estos canales y te respondemos a la brevedad.',
  },
  envios: {
    titulo: 'Envíos y entregas',
    texto:
      'Despachamos a todo el país con seguimiento. Estos son los métodos activos de esta tienda:',
  },
  devoluciones: {
    titulo: 'Devoluciones',
    texto:
      'Tienes 30 días desde la entrega para cambios y devoluciones. El producto debe estar sin uso y con su empaque.',
  },
};

function esObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

type InfoTema = {
  titulo: string;
  subtitulo?: string;
  texto: string;
  email?: string;
  telefono?: string;
  whatsapp?: string;
  direccion?: string;
  horario?: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  web?: string;
};

function contenidoDeTema(tienda: VitrinaTienda | null, seccion: string): InfoTema {
  const base = CONTENIDO[seccion] ?? CONTENIDO.nosotros;
  if (!tienda) return { titulo: base.titulo, texto: base.texto };
  const crudo =
    esObj(tienda.temaCrudo) ? tienda.temaCrudo
    : typeof tienda.tema === 'object' && tienda.tema !== null ? (tienda.tema as unknown) : null;
  if (!esObj(crudo)) return { titulo: base.titulo, texto: base.texto };
  const paginas = esObj(crudo.paginas) ? crudo.paginas : null;
  const pagina = paginas && esObj(paginas[seccion]) ? (paginas[seccion] as Record<string, unknown>) : null;
  if (!pagina) return { titulo: base.titulo, texto: base.texto };
  const str = (k: string) =>
    typeof pagina[k] === 'string' && (pagina[k] as string).trim() ? (pagina[k] as string).trim() : undefined;
  return {
    titulo: str('titulo') ?? base.titulo,
    subtitulo: str('subtitulo'),
    texto: str('texto') ?? base.texto,
    email: str('email'),
    telefono: str('telefono'),
    whatsapp: str('whatsapp'),
    direccion: str('direccion'),
    horario: str('horario'),
    instagram: str('instagram'),
    facebook: str('facebook'),
    tiktok: str('tiktok'),
    web: str('web'),
  };
}

export default function InfoPage({ seccion }: { seccion: string }) {
  const { slug = '' } = useParams();
  const { tienda, esIndice } = useVitrinaCtx();
  const [metodos, setMetodos] = useState<MetodoEnvioAdmin[]>([]);
  const info = contenidoDeTema(tienda, seccion);

  useEffect(() => {
    let viva = true;
    listarMetodos(slug)
      .then((m) => viva && setMetodos(m as MetodoEnvioAdmin[]))
      .catch(() => {});
    return () => {
      viva = false;
    };
  }, [slug]);

  if (!info) return <Navigate to={`/t/${slug}`} replace />;
  // (Índice ahora tiene sus propias páginas /nosotros y /contacto, como Gummi)

  const parrafos = info.texto.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <div className="min-h-screen bg-[#fff8f6]">
      <main className={`mx-auto max-w-[720px] px-5 pb-10 ${esIndice ? 'pt-28' : 'pt-10'}`}>
        <p className="m-0 text-[12px] font-bold uppercase tracking-[0.16em] text-[#9d9d9d]">
          {tienda?.nombre ?? 'Tienda'}
        </p>
        <h1 className="m-0 mt-1 text-[28px] font-extrabold tracking-tight text-[#454545]">
          {info.titulo}
        </h1>
        {info.subtitulo && (
          <p className="mt-1 text-[16px] font-semibold text-[#59413c]">{info.subtitulo}</p>
        )}
        <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-[#59413c]">
          {parrafos.map((p, i) => (
            <p key={i} className="m-0 whitespace-pre-line">{p}</p>
          ))}
        </div>
        {seccion === 'envios' && (
          <ul className="m-0 mt-4 list-none divide-y divide-[#f0e6e2] rounded-2xl bg-white p-0 shadow-sm">
            {metodos.length === 0 && (
              <li className="px-5 py-4 text-[14px] text-[#9d9d9d]">Sin métodos publicados por ahora.</li>
            )}
            {metodos.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 px-5 py-4">
                <span className="text-[14px] font-bold text-[#454545]">{m.nombre}</span>
                <span className="text-[14px] font-bold text-[#454545]">S/ {m.precio.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        )}
        {seccion === 'contacto' && (
          <BloqueContacto tienda={tienda} metodos={metodos} info={info} />
        )}
        <Link
          to={`/t/${slug}`}
          className="mt-6 inline-block rounded-full bg-[#454545] px-8 py-3 text-[12px] font-bold tracking-[0.12em] text-white no-underline"
        >
          VOLVER A LA TIENDA
        </Link>
      </main>
    </div>
  );
}

function BloqueContacto({
  tienda,
  metodos,
  info,
}: {
  tienda: VitrinaTienda | null;
  metodos: MetodoEnvioAdmin[];
  info: InfoTema;
}) {
  const acento = acentoDe(tienda);
  const nombre = tienda?.nombre ?? 'la tienda';

  const canales: Array<{ icono: typeof Mail; titulo: string; valor: string }> = [];
  if (info.email) canales.push({ icono: Mail, titulo: 'Correo', valor: info.email });
  if (info.telefono) canales.push({ icono: MessageCircle, titulo: 'Teléfono', valor: info.telefono });
  if (info.whatsapp) canales.push({ icono: MessageCircle, titulo: 'WhatsApp', valor: info.whatsapp });
  if (info.direccion) canales.push({ icono: AtSign, titulo: 'Dirección', valor: info.direccion });
  if (info.horario) canales.push({ icono: Clock, titulo: 'Horario', valor: info.horario });
  const redes = [
    { url: info.instagram, etiqueta: 'Instagram', icono: AtSign },
    { url: info.facebook, etiqueta: 'Facebook', icono: Globe },
    { url: info.tiktok, etiqueta: 'TikTok', icono: Globe },
    { url: info.web, etiqueta: 'Web', icono: Globe },
  ].filter((r) => r.url);

  return (
    <>
      {canales.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {canales.map(({ icono: Icono, titulo, valor }) => (
            <div key={titulo} className="rounded-2xl border border-[#f0e6e2] bg-white p-5 shadow-sm">
              <span
                className="grid h-10 w-10 place-items-center rounded-full"
                style={{ background: `${acento}1A`, color: acento }}
              >
                <Icono className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="m-0 mt-3 text-[13px] font-extrabold uppercase tracking-[0.08em] text-[#454545]">
                {titulo}
              </h3>
              <p className="m-0 mt-1 break-words text-[14px] font-bold text-[#454545]">{valor}</p>
            </div>
          ))}
        </div>
      )}
      {canales.length === 0 && (
        <p className="mt-5 text-[14px] text-[#9d9d9d]">
          Esta tienda aún no publica canales de contacto. Escríbenos por los medios que te compartan.
        </p>
      )}

      {redes.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[#f0e6e2] bg-white p-5 shadow-sm">
          <span className="text-[13px] font-bold text-[#454545]">Síguenos:</span>
          {redes.map(({ url, etiqueta, icono: Icono }) => (
            <a
              key={etiqueta}
              href={url as string}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold no-underline transition-colors"
              style={{ background: `${acento}1A`, color: acento }}
              aria-label={etiqueta}
            >
              <Icono className="h-4 w-4" aria-hidden="true" />
              {etiqueta}
            </a>
          ))}
        </div>
      )}

      <h2 className="m-0 mt-8 text-[20px] font-extrabold tracking-tight text-[#454545]">
        Preguntas frecuentes
      </h2>
      <div className="mt-4 space-y-2.5">
        <Faq pregunta="¿Cuánto tarda mi pedido?">
          Depende del método que elijas al pagar. Métodos activos de {nombre}:
          {metodos.length === 0 ? (
            <p className="m-0 mt-2 text-[13px] text-[#9d9d9d]">Esta tienda aún no publica métodos de envío.</p>
          ) : (
            <ul className="m-0 mt-2 list-none space-y-1 p-0">
              {metodos.map((m) => (
                <li key={m.id} className="flex justify-between text-[13px] text-[#59413c]">
                  <span>{m.nombre}</span>
                  <b>S/ {m.precio.toFixed(2)}</b>
                </li>
              ))}
            </ul>
          )}
        </Faq>
      </div>
    </>
  );
}

function Faq({ pregunta, children }: { pregunta: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-2xl border border-[#f0e6e2] bg-white px-5 py-4 shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-bold text-[#454545] [&::-webkit-details-marker]:hidden">
        {pregunta}
        <ChevronDown
          className="h-4 w-4 shrink-0 text-[#9d9d9d] transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="mt-2 text-[13px] leading-relaxed text-[#59413c]">{children}</div>
    </details>
  );
}