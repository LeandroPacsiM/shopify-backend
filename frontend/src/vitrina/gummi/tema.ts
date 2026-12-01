/** Modelo del editor de temas (estilo Shopify, sin tanta dificultad).
 * El back guarda el JSON tal cual (`tema_config`); aquí se mezcla con
 * valores por defecto para que la vitrina nunca quede rota. */

export interface SeccionAnuncio {
  visible: boolean;
  texto: string;
}

export interface SeccionHero {
  visible: boolean;
  etiqueta: string;
  titulo: string;
  subtitulo: string;
  textoBoton: string;
  opacidad: number;
}

export interface ItemBeneficio {
  titulo: string;
  texto: string;
}

export interface SeccionDestacados {
  visible: boolean;
  titulo: string;
  subtitulo: string;
  coleccion: string;
  limite: number;
}

export interface SeccionBeneficios {
  visible: boolean;
  items: ItemBeneficio[];
}

export interface SeccionBoletin {
  visible: boolean;
  titulo: string;
  texto: string;
}

export interface PaginaTema {
  titulo: string;
  subtitulo?: string;
  texto: string;
  // Contacto (opcionales; se renderizan solo si se llenan — honesto)
  email?: string;
  telefono?: string;
  whatsapp?: string;
  direccion?: string;
  horario?: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  web?: string;
}

export interface PaginasTema {
  nosotros: PaginaTema;
  contacto: PaginaTema;
}

export interface SeccionDeal {
  visible: boolean;
  titulo: string;
}

export interface SeccionNovedades {
  visible: boolean;
  titulo: string;
}

export interface SeccionEditorial {
  visible: boolean;
  titulo: string;
  texto: string;
}

export interface SeccionGaleria {
  visible: boolean;
  titulo: string;
}

export interface SeccionShopAll {
  visible: boolean;
  titulo: string;
  subtitulo: string;
}

export interface TemaConfig {
  anuncio: SeccionAnuncio;
  hero: SeccionHero;
  destacados: SeccionDestacados;
  beneficios: SeccionBeneficios;
  boletin: SeccionBoletin;
  deal: SeccionDeal;
  novedades: SeccionNovedades;
  editorial: SeccionEditorial;
  galeria: SeccionGaleria;
  shopAll: SeccionShopAll;
  pieVisible: boolean;
  /** Imágenes de la plantilla subidas por el dueño (V39): clave → url
   * pública. Ausente = la plantilla muestra la suya. */
  imagenes: Record<string, string>;
  /** Contenido editable de las páginas informativas. */
  paginas: {
    nosotros: PaginaTema;
    contacto: PaginaTema;
  };
}

export type IdSeccion = 'anuncio' | 'hero' | 'destacados' | 'beneficios' | 'boletin' | 'deal' | 'editorial' | 'novedades' | 'galeria' | 'shopAll' | 'pie';

export const PAGINAS_POR_DEFECTO: PaginasTema = {
  nosotros: {
    titulo: 'Nosotros',
    subtitulo: 'Una tienda local con los productos que cuidamos de elegir.',
    texto:
      'Somos un comercio de barrio: seleccionamos cada producto pensando en ti y en tu familia. Gracias por apoyar el comercio de tu ciudad.\n\nCreemos en trato cercano, en responder rápido y en que comprar local sea fácil. Si algo no te convence, nos escribes y lo resolvemos.',
  },
  contacto: {
    titulo: 'Contacto',
    subtitulo: 'Estamos para ayudarte.',
    texto:
      '¿Dudas con un pedido o un producto? Escríbenos por cualquiera de estos canales y te respondemos a la brevedad.',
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

export const SECCIONES: Array<{
  grupo: string;
  secciones: Array<{ id: IdSeccion; etiqueta: string; ayuda: string }>;
}> = [
  {
    grupo: 'Encabezado',
    secciones: [{ id: 'anuncio', etiqueta: 'Barra de anuncios', ayuda: 'Texto fino sobre el menú' }],
  },
  {
    grupo: 'Plantilla (inicio)',
    secciones: [
      { id: 'hero', etiqueta: 'Banner hero', ayuda: 'Portada con título y botón' },
      { id: 'destacados', etiqueta: 'Colección destacada', ayuda: 'Carrusel sobre el catálogo' },
      { id: 'beneficios', etiqueta: 'Beneficios de marca', ayuda: '4 sellos de confianza' },
      { id: 'boletin', etiqueta: 'Boletín', ayuda: 'Captura de correos' },
    ],
  },
  {
    grupo: 'Secciones del home',
    secciones: [
      { id: 'deal', etiqueta: 'Ofertas', ayuda: 'Grilla de selección' },
      { id: 'novedades', etiqueta: 'Novedades', ayuda: 'Grilla NUESTROS PRODUCTOS' },
      { id: 'editorial', etiqueta: 'Editorial', ayuda: 'Texto + imagen' },
      { id: 'galeria', etiqueta: 'Galería', ayuda: 'Grilla de fotos' },
      { id: 'shopAll', etiqueta: 'Todos los productos', ayuda: 'Teaser del catálogo' },
    ],
  },
  {
    grupo: 'Pie de página',
    secciones: [{ id: 'pie', etiqueta: 'Contenido y enlaces', ayuda: 'Info, enlaces y pagos' }],
  },
];

export const TEMA_POR_DEFECTO: TemaConfig = {
  anuncio: { visible: true, texto: 'Compra directa · Sin intermediarios' },
  hero: { visible: true, etiqueta: '', titulo: '', subtitulo: '', textoBoton: 'Ver productos', opacidad: 35 },
  destacados: {
    visible: true,
    titulo: 'Destacados',
    subtitulo: 'Los favoritos de la tienda',
    coleccion: '',
    limite: 4,
  },
  beneficios: {
    visible: true,
    items: [
      { titulo: 'Directo', texto: 'Del catálogo de tu tienda.' },
      { titulo: 'Coordinado', texto: 'Trato directo con el dueño.' },
      { titulo: 'Local', texto: 'Apoyas el comercio de tu ciudad.' },
    ],
  },
  boletin: {
    visible: true,
    titulo: 'Novedades',
    texto: 'Muy pronto podrás suscribirte a las novedades por correo.',
  },
  deal: { visible: true, titulo: 'SELECCIÓN' },
  novedades: { visible: true, titulo: 'NUESTROS PRODUCTOS SON' },
  editorial: {
    visible: true,
    titulo: 'NUESTRA SELECCIÓN',
    texto: 'Lo elegido por la tienda, directo para ti.',
  },
  galeria: { visible: true, titulo: 'GALERÍA' },
  shopAll: {
    visible: true,
    titulo: 'TODOS LOS PRODUCTOS',
    subtitulo: 'Un vistazo al catálogo — el resto te espera en la tienda.',
  },
  pieVisible: true,
  imagenes: {},
  paginas: PAGINAS_POR_DEFECTO,
};

function esObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function texto(v: unknown, fb: string): string {
  return typeof v === 'string' ? v.slice(0, 300) : fb;
}

export function textoLargo(v: unknown, fb: string): string {
  return typeof v === 'string' ? v.slice(0, 4000) : fb;
}

export function textoCorto(v: unknown): string {
  return typeof v === 'string' ? v.trim().slice(0, 300) : '';
}

function numero(v: unknown, fb: number, min: number, max: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : fb;
  return Math.min(max, Math.max(min, n));
}

/** Mezcla JSON guardado con el defecto (tolera corrupto/parcial). */
export function mezclarTema(crudo: unknown): TemaConfig {
  const d = TEMA_POR_DEFECTO;
  const o = esObj(crudo) ? crudo : {};
  const anuncio = esObj(o.anuncio) ? o.anuncio : {};
  const hero = esObj(o.hero) ? o.hero : {};
  const destacados = esObj(o.destacados) ? o.destacados : {};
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
  const itemsCrudos = Array.isArray(beneficios.items) ? beneficios.items : [];
  // Tolerante al largo del defecto (los beneficios de plantilla pueden
  // cambiar): mezcla lo guardado sobre el fallback solo cuando existe.
  const items: ItemBeneficio[] = [0, 1, 2, 3]
    .map((i) => {
      const it = esObj(itemsCrudos[i]) ? (itemsCrudos[i] as Record<string, unknown>) : null;
      const fb = d.beneficios.items[i];
      if (!it && !fb) return null;
      return {
        titulo: texto(it?.titulo, fb?.titulo ?? ''),
        texto: texto(it?.texto, fb?.texto ?? ''),
      };
    })
    .filter((x): x is ItemBeneficio => x !== null);
  return {
    anuncio: {
      visible: typeof anuncio.visible === 'boolean' ? anuncio.visible : d.anuncio.visible,
      texto: texto(anuncio.texto, d.anuncio.texto),
    },
    hero: {
      visible: typeof hero.visible === 'boolean' ? hero.visible : d.hero.visible,
      etiqueta: texto(hero.etiqueta, ''),
      titulo: texto(hero.titulo, ''),
      subtitulo: texto(hero.subtitulo, ''),
      textoBoton: texto(hero.textoBoton, d.hero.textoBoton),
      opacidad: numero(hero.opacidad, d.hero.opacidad, 0, 70),
    },
    destacados: {
      visible: typeof destacados.visible === 'boolean' ? destacados.visible : d.destacados.visible,
      titulo: texto(destacados.titulo, d.destacados.titulo),
      subtitulo: texto(destacados.subtitulo, d.destacados.subtitulo),
      coleccion: texto(destacados.coleccion, ''),
      limite: numero(destacados.limite, d.destacados.limite, 2, 8),
    },
    beneficios: { visible: typeof beneficios.visible === 'boolean' ? beneficios.visible : true, items },
    boletin: {
      visible: typeof boletin.visible === 'boolean' ? boletin.visible : d.boletin.visible,
      titulo: texto(boletin.titulo, d.boletin.titulo),
      texto: texto(boletin.texto, d.boletin.texto),
    },
    deal: {
      visible: typeof deal.visible === 'boolean' ? deal.visible : d.deal.visible,
      titulo: texto(deal.titulo, d.deal.titulo),
    },
    novedades: {
      visible: typeof novedades.visible === 'boolean' ? novedades.visible : d.novedades.visible,
      titulo: texto(novedades.titulo, d.novedades.titulo),
    },
    editorial: {
      visible: typeof editorial.visible === 'boolean' ? editorial.visible : d.editorial.visible,
      titulo: texto(editorial.titulo, d.editorial.titulo),
      texto: textoLargo(editorial.texto, d.editorial.texto),
    },
    galeria: {
      visible: typeof galeria.visible === 'boolean' ? galeria.visible : d.galeria.visible,
      titulo: texto(galeria.titulo, d.galeria.titulo),
    },
    shopAll: {
      visible: typeof shopAll.visible === 'boolean' ? shopAll.visible : d.shopAll.visible,
      titulo: texto(shopAll.titulo, d.shopAll.titulo),
      subtitulo: texto(shopAll.subtitulo, d.shopAll.subtitulo),
    },
    pieVisible: typeof o.pieVisible === 'boolean' ? o.pieVisible : true,
    imagenes,
    paginas: {
      nosotros: {
        titulo: texto(nosotrosCrudo.titulo, d.paginas.nosotros.titulo),
        subtitulo: texto(nosotrosCrudo.subtitulo, d.paginas.nosotros.subtitulo ?? ''),
        texto: textoLargo(nosotrosCrudo.texto, d.paginas.nosotros.texto),
      },
      contacto: {
        titulo: texto(contactoCrudo.titulo, d.paginas.contacto.titulo),
        subtitulo: texto(contactoCrudo.subtitulo, d.paginas.contacto.subtitulo ?? ''),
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
export function parsearTemaConfig(config: string | null | undefined): TemaConfig {
  if (!config) return structuredClone(TEMA_POR_DEFECTO);
  try {
    return mezclarTema(JSON.parse(config) as unknown);
  } catch {
    return structuredClone(TEMA_POR_DEFECTO);
  }
}
