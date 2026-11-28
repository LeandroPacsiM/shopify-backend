/** Modelo del editor para la plantilla Índice (estilo revista/catálogo).
 * El back guarda el JSON tal cual (`tema_config`); aquí se mezcla con
 * valores por defecto para que la vitrina nunca quede rota. Las claves no
 * pisan a las de Gummi: ambas plantillas pueden convivir en el mismo JSON. */

import { textoLargo, textoCorto, type PaginaTema, type SeccionBeneficios, type SeccionBoletin, type SeccionAnuncio } from '../gummi/tema';

export type PaginaIndice = PaginaTema;

export interface SeccionPortada {
  visible: boolean;
  etiqueta: string;
  titulo: string;
  subtitulo: string;
  textoBoton: string;
}

export interface SeccionLookbook {
  visible: boolean;
  titulo: string;
  limite: number;
}

export interface SeccionCatalogoIndice {
  visible: boolean;
  titulo: string;
}

export interface SeccionHistoria {
  visible: boolean;
  titulo: string;
  texto: string;
}

export interface SeccionDealIndice {
  visible: boolean;
  titulo: string;
}

export interface SeccionNovedadesIndice {
  visible: boolean;
  titulo: string;
}

export interface SeccionEditorialIndice {
  visible: boolean;
  titulo: string;
  texto: string;
}

export interface SeccionGaleriaIndice {
  visible: boolean;
  titulo: string;
}

export interface SeccionShopAllIndice {
  visible: boolean;
  titulo: string;
  subtitulo: string;
}

export interface TemaIndice {
  anuncio: SeccionAnuncio;
  portada: SeccionPortada;
  lookbook: SeccionLookbook;
  catalogo: SeccionCatalogoIndice;
  historia: SeccionHistoria;
  beneficios: SeccionBeneficios;
  boletin: SeccionBoletin;
  deal: SeccionDealIndice;
  novedades: SeccionNovedadesIndice;
  editorial: SeccionEditorialIndice;
  galeria: SeccionGaleriaIndice;
  shopAll: SeccionShopAllIndice;
  pieVisible: boolean;
  /** Imágenes de la plantilla subidas por el dueño (V39). */
  imagenes: Record<string, string>;
  /** Contenido editable de las páginas informativas. */
  paginas: {
    nosotros: PaginaTema;
    contacto: PaginaTema;
  };
}

export const PAGINAS_INDICE_POR_DEFECTO = {
  nosotros: {
    titulo: 'Nosotros',
    subtitulo: 'Pocas cosas, bien elegidas.',
    texto:
      'Pocas cosas, bien elegidas. Cada pieza de este índice pasó por nuestras manos antes que por las tuyas.\n\nCreemos en el detalle, en la materia prima y en que menos es más. Si algo no te convence, nos escribes.',
  },
  contacto: {
    titulo: 'Contacto',
    subtitulo: 'Directo al grano.',
    texto: 'Escríbenos y te respondemos a la brevedad. Sin formularios eternos: directo al grano.',
    email: '',
    telefono: '',
    whatsapp: '',
    direccion: '',
    horario: '',
    instagram: '',
    facebook: '',
    tiktok: '',
    web: '',
  },
};

export type IdSeccionIndice = 'anuncio' | 'portada' | 'lookbook' | 'catalogo' | 'historia' | 'beneficios' | 'boletin' | 'editorial' | 'galeria' | 'shopAll' | 'deal' | 'novedades' | 'pie';

export const SECCIONES_INDICE: Array<{
  grupo: string;
  secciones: Array<{ id: IdSeccionIndice; etiqueta: string; ayuda: string }>;
}> = [
  {
    grupo: 'Encabezado',
    secciones: [{ id: 'anuncio', etiqueta: 'Barra de anuncios', ayuda: 'Texto fino sobre el menú' }],
  },
  {
    grupo: 'Página de inicio',
    secciones: [
      { id: 'portada', etiqueta: 'Portada', ayuda: 'Titular grande estilo revista' },
      { id: 'lookbook', etiqueta: 'Destacados', ayuda: 'Carrusel horizontal' },
      { id: 'catalogo', etiqueta: 'Índice completo', ayuda: 'Buscador + filas por producto' },
      { id: 'historia', etiqueta: 'Nuestra forma de elegir', ayuda: 'Texto de la tienda' },
    ],
  },
  {
    grupo: 'Secciones del home',
    secciones: [
      { id: 'beneficios', etiqueta: 'Beneficios de marca', ayuda: '4 sellos de confianza' },
      { id: 'boletin', etiqueta: 'Boletín', ayuda: 'Captura de correos' },
      { id: 'editorial', etiqueta: 'Editorial', ayuda: 'Texto + imagen' },
      { id: 'galeria', etiqueta: 'Galería', ayuda: 'Grilla de fotos' },
      { id: 'shopAll', etiqueta: 'Todos los productos', ayuda: 'Teaser del catálogo' },
      { id: 'deal', etiqueta: 'Ofertas', ayuda: 'Grilla de ofertas' },
      { id: 'novedades', etiqueta: 'Novedades', ayuda: 'Grilla de novedades' },
    ],
  },
  {
    grupo: 'Pie de página',
    secciones: [{ id: 'pie', etiqueta: 'Contenido y enlaces', ayuda: 'Info, enlaces y pagos' }],
  },
];

export const TEMA_INDICE_POR_DEFECTO: TemaIndice = {
  anuncio: { visible: true, texto: 'Compra directa · Pago 100% seguro' },
  portada: {
    visible: true,
    etiqueta: 'Colección 2026',
    titulo: '',
    subtitulo: '',
    textoBoton: 'Ver el índice',
  },
  lookbook: { visible: true, titulo: 'Destacados', limite: 4 },
  catalogo: { visible: true, titulo: 'Índice completo' },
  historia: { visible: true, titulo: 'Pocas cosas, bien elegidas', texto: '' },
  beneficios: {
    visible: true,
    items: [
      { titulo: 'Directo', texto: 'Del catálogo de tu tienda.' },
      { titulo: 'Despacho', texto: 'Coordinado con la tienda.' },
      { titulo: 'Garantía', texto: 'Compra protegida.' },
      { titulo: 'Pago seguro', texto: 'Cifrado en el checkout.' },
    ],
  },
  boletin: {
    visible: true,
    titulo: 'Novedades',
    texto: 'Déjanos tu correo y te avisamos de productos nuevos.',
  },
  deal: { visible: true, titulo: 'SELECCIÓN' },
  novedades: { visible: true, titulo: 'RECIÉN LLEGADOS' },
  editorial: {
    visible: true,
    titulo: 'NUESTRA FORMA DE ELEGIR',
    texto: 'Cada pieza de este índice pasó por nuestras manos antes que por las tuyas.',
  },
  galeria: { visible: true, titulo: '#ÍNDICE' },
  shopAll: {
    visible: true,
    titulo: 'VER TODO EL ÍNDICE',
    subtitulo: 'El catálogo completo, sin filtros.',
  },
  pieVisible: true,
  imagenes: {},
  paginas: PAGINAS_INDICE_POR_DEFECTO,
};

function esObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function texto(v: unknown, fb: string, max = 300): string {
  return typeof v === 'string' ? v.slice(0, max) : fb;
}

function numero(v: unknown, fb: number, min: number, max: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : fb;
  return Math.min(max, Math.max(min, n));
}

/** Mezcla JSON guardado con el defecto (tolera corrupto/parcial). */
export function mezclarIndice(crudo: unknown): TemaIndice {
  const d = TEMA_INDICE_POR_DEFECTO;
  const o = esObj(crudo) ? crudo : {};
  const anuncio = esObj(o.anuncio) ? o.anuncio : {};
  const portada = esObj(o.portada) ? o.portada : {};
  const lookbook = esObj(o.lookbook) ? o.lookbook : {};
  const catalogo = esObj(o.catalogo) ? o.catalogo : {};
  const historia = esObj(o.historia) ? o.historia : {};
  const beneficios = esObj(o.beneficios) ? o.beneficios : {};
  const boletin = esObj(o.boletin) ? o.boletin : {};
  const deal = esObj(o.deal) ? o.deal : {};
  const novedades = esObj(o.novedades) ? o.novedades : {};
  const editorial = esObj(o.editorial) ? o.editorial : {};
  const galeria = esObj(o.galeria) ? o.galeria : {};
  const shopAll = esObj(o.shopAll) ? o.shopAll : {};
  const imagenesCrudo = esObj(o.imagenes) ? o.imagenes : {};
  const imagenes: Record<string, string> = {};
  Object.entries(imagenesCrudo).forEach(([clave, valor]) => {
    if (typeof valor === 'string' && valor.startsWith('/api/') && valor.length <= 500) {
      imagenes[clave] = valor;
    }
  });
  const paginasCrudo = esObj(o.paginas) ? o.paginas : {};
  const nosotrosCrudo = esObj(paginasCrudo.nosotros) ? paginasCrudo.nosotros : {};
  const contactoCrudo = esObj(paginasCrudo.contacto) ? paginasCrudo.contacto : {};
  return {
    anuncio: {
      visible: typeof anuncio.visible === 'boolean' ? anuncio.visible : d.anuncio.visible,
      texto: texto(anuncio.texto, d.anuncio.texto, 200),
    },
    portada: {
      visible: typeof portada.visible === 'boolean' ? portada.visible : d.portada.visible,
      etiqueta: texto(portada.etiqueta, d.portada.etiqueta, 60),
      titulo: texto(portada.titulo, '', 80),
      subtitulo: texto(portada.subtitulo, '', 200),
      textoBoton: texto(portada.textoBoton, d.portada.textoBoton, 40),
    },
    lookbook: {
      visible: typeof lookbook.visible === 'boolean' ? lookbook.visible : d.lookbook.visible,
      titulo: texto(lookbook.titulo, d.lookbook.titulo, 60),
      limite: numero(lookbook.limite, d.lookbook.limite, 2, 8),
    },
    catalogo: {
      visible: typeof catalogo.visible === 'boolean' ? catalogo.visible : d.catalogo.visible,
      titulo: texto(catalogo.titulo, d.catalogo.titulo, 60),
    },
    historia: {
      visible: typeof historia.visible === 'boolean' ? historia.visible : d.historia.visible,
      titulo: texto(historia.titulo, d.historia.titulo, 80),
      texto: texto(historia.texto, '', 500),
    },
    beneficios: {
      visible: typeof beneficios.visible === 'boolean' ? beneficios.visible : d.beneficios.visible,
      items: Array.isArray(beneficios.items)
        ? beneficios.items.slice(0, 4).map((it, i) => {
            const fb = d.beneficios.items[i] ?? d.beneficios.items[0];
            const o = esObj(it) ? (it as Record<string, unknown>) : {};
            return { titulo: texto(o.titulo, fb.titulo, 30), texto: texto(o.texto, fb.texto, 80) };
          })
        : d.beneficios.items,
    },
    boletin: {
      visible: typeof boletin.visible === 'boolean' ? boletin.visible : d.boletin.visible,
      titulo: texto(boletin.titulo, d.boletin.titulo, 60),
      texto: texto(boletin.texto, d.boletin.texto, 200),
    },
    deal: {
      visible: typeof deal.visible === 'boolean' ? deal.visible : d.deal.visible,
      titulo: texto(deal.titulo, d.deal.titulo, 60),
    },
    novedades: {
      visible: typeof novedades.visible === 'boolean' ? novedades.visible : d.novedades.visible,
      titulo: texto(novedades.titulo, d.novedades.titulo, 60),
    },
    editorial: {
      visible: typeof editorial.visible === 'boolean' ? editorial.visible : d.editorial.visible,
      titulo: texto(editorial.titulo, d.editorial.titulo, 80),
      texto: textoLargo(editorial.texto, d.editorial.texto),
    },
    galeria: {
      visible: typeof galeria.visible === 'boolean' ? galeria.visible : d.galeria.visible,
      titulo: texto(galeria.titulo, d.galeria.titulo, 60),
    },
    shopAll: {
      visible: typeof shopAll.visible === 'boolean' ? shopAll.visible : d.shopAll.visible,
      titulo: texto(shopAll.titulo, d.shopAll.titulo, 60),
      subtitulo: texto(shopAll.subtitulo, d.shopAll.subtitulo, 120),
    },
    pieVisible: typeof o.pieVisible === 'boolean' ? o.pieVisible : d.pieVisible,
    imagenes,
    paginas: {
      nosotros: {
        titulo: texto(nosotrosCrudo.titulo, d.paginas.nosotros.titulo, 80),
        subtitulo: texto(nosotrosCrudo.subtitulo, d.paginas.nosotros.subtitulo ?? '', 200),
        texto: textoLargo(nosotrosCrudo.texto, d.paginas.nosotros.texto),
      },
      contacto: {
        titulo: texto(contactoCrudo.titulo, d.paginas.contacto.titulo, 80),
        subtitulo: texto(contactoCrudo.subtitulo, d.paginas.contacto.subtitulo ?? '', 200),
        texto: textoLargo(contactoCrudo.texto, d.paginas.contacto.texto),
        email: textoCorto(contactoCrudo.email),
        telefono: textoCorto(contactoCrudo.telefono),
        whatsapp: textoCorto(contactoCrudo.whatsapp),
        direccion: textoCorto(contactoCrudo.direccion),
        horario: textoCorto(contactoCrudo.horario),
        instagram: textoCorto(contactoCrudo.instagram),
        facebook: textoCorto(contactoCrudo.facebook),
        tiktok: textoCorto(contactoCrudo.tiktok),
        web: textoCorto(contactoCrudo.web),
      },
    },
  };
}

/** Lee el JSON del back sin romper si viene corrupto. */
export function parsearTemaIndice(config: string | null | undefined): TemaIndice {
  if (!config) return structuredClone(TEMA_INDICE_POR_DEFECTO);
  try {
    return mezclarIndice(JSON.parse(config) as unknown);
  } catch {
    return structuredClone(TEMA_INDICE_POR_DEFECTO);
  }
}
