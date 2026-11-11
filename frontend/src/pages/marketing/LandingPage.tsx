import { Link } from 'react-router-dom';

const STATS = [
  { n: 'Millones', d: 'de comercios en todo el mundo' },
  { n: '170+', d: 'países representados' },
  { n: '10%', d: 'del comercio electrónico de EE. UU.' },
  { n: '$444B', d: 'actividad económica global' },
];

const FEATURES = [
  {
    t: 'Crea tu tienda online',
    d: 'Dale vida a tu visión con nuestro creador con arrastrar y soltar. Sin saber programar: solo tu próxima gran idea.',
    l: 'Constructor de tiendas',
  },
  {
    t: 'Diseña la marca que quieres',
    d: 'Elige entre plantillas personalizables creadas por una comunidad de diseñadores de talla mundial.',
    l: 'Tienda de temas',
  },
  {
    t: 'Poténciala con apps',
    d: 'Agrega funciones a tu tienda con apps creadas por desarrolladores de confianza.',
    l: 'Tienda de apps',
  },
];

const SEGMENTS = ['Enterprise', 'Plus', 'Partners', 'Developers', 'Retail'];

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="landing-nav">
        <span className="logo">
          <span className="bag">S</span> shopify
        </span>
        <nav>
          <span>Soluciones</span>
          <span>Precios</span>
          <span>Recursos</span>
          <span>Novedades</span>
        </nav>
        <div className="landing-cta">
          <Link to="/login" className="login-link">
            Iniciar sesión
          </Link>
          <Link to="/registro" className="btn btn-primary" style={{ width: 'auto' }}>
            Empezar gratis
          </Link>
        </div>
      </header>

      <section className="landing-hero">
        <h1>
          Hacer el comercio mejor
          <br />
          para todos
        </h1>
        <p>
          Apoyamos a la próxima generación de emprendedores, a las marcas más grandes del mundo y a
          todos los que están en medio.
        </p>
        <div className="btn-row" style={{ maxWidth: 420 }}>
          <Link to="/registro" className="btn btn-primary" style={{ flex: 1, textAlign: 'center' }}>
            Empezar gratis
          </Link>
          <Link to="/login" className="btn" style={{ flex: 1, textAlign: 'center' }}>
            Iniciar sesión
          </Link>
        </div>
        <p className="muted small">Empieza gratis y vende en minutos. Sin tarjeta.</p>
      </section>

      <section className="landing-stats">
        {STATS.map((s) => (
          <div key={s.n} className="landing-stat">
            <strong>{s.n}</strong>
            <span>{s.d}</span>
          </div>
        ))}
      </section>

      <section className="landing-section">
        <p className="kicker">Crea una tienda online</p>
        <h2>Tu tienda, a tu manera</h2>
        <div className="landing-mock">Vista previa de tu tienda — así se verá tu escaparate</div>
        <div className="grid-3">
          {FEATURES.map((f) => (
            <div key={f.t} className="stat">
              <h3>{f.t}</h3>
              <p className="muted">{f.d}</p>
              <span className="fake-link">{f.l}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section">
        <p className="kicker">Canales de venta</p>
        <h2>Vende a cada cliente, en todas partes</h2>
        <p className="muted" style={{ maxWidth: 640 }}>
          Vende online, en persona y en todo el mundo con las herramientas de marketing,
          integraciones sociales y canales de venta que necesitas.
        </p>
        <Link to="/registro" className="btn btn-primary" style={{ width: 'auto', marginTop: 12 }}>
          Empezar a vender
        </Link>
        <div className="landing-cards">
          <div className="landing-mock tall">Tu tienda online</div>
          <div className="landing-mock tall">Punto de venta</div>
          <div className="landing-mock tall">Redes sociales</div>
        </div>
      </section>

      <section className="landing-section">
        <p className="kicker">Para todos los tamaños</p>
        <h2>Hay un plan para ti</h2>
        <div className="landing-segments">
          {SEGMENTS.map((s) => (
            <span key={s} className="badge badge-full" style={{ fontSize: 14, padding: '8px 16px' }}>
              {s}
            </span>
          ))}
        </div>
      </section>

      <section className="landing-final">
        <h2>¿Lista tu idea? Súbela hoy.</h2>
        <Link to="/registro" className="btn btn-primary" style={{ width: 'auto' }}>
          Crear mi tienda gratis
        </Link>
      </section>

      <footer className="landing-footer">
        <span className="logo">
          <span className="bag">S</span> shopify
        </span>
        <span className="muted small">Réplica con fines educativos · Hecha con React + Vite</span>
        <Link to="/login" className="muted small">
          Entrar al panel
        </Link>
      </footer>
    </div>
  );
}
