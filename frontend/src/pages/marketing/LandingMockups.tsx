import { Coffee, Heart } from 'lucide-react';
import { MOCK_PEDIDO, MOCK_POST, MOCK_PRODUCTOS } from './mockData';

/** Mini catálogo mock para la tarjeta "online". */
export function MockGrid() {
  return (
    <div className="mock-card">
      <h4>Tu tienda online</h4>
      <div className="mock-grid">
        {MOCK_PRODUCTOS.map((p) => (
          <div key={p.id} className="mock-grid-item">
            <span className="mock-thumb" style={{ background: p.color }}>
              {p.inicial}
            </span>
            <span>{p.nombre}</span>
            <strong>{p.precio}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Vista previa mock del editor: sidebar + producto destacado (datos mock, sin backend). */
export function MockStorePreview() {
  const [p] = MOCK_PRODUCTOS;
  return (
    <div className="mock-store">
      <aside className="mock-store-side">
        <strong>SnowDevil</strong>
        <span className="mock-store-item active">Home page</span>
        <span className="mock-store-item">Header</span>
        <span className="mock-store-item">Featured product</span>
        <span className="mock-store-item">Newsletter</span>
        <span className="mock-store-item">Footer</span>
      </aside>
      <div className="mock-store-main">
        <div className="mock-product-img" style={{ background: p.color }}>
          {p.inicial}
        </div>
        <div className="mock-product-info">
          <h3>{p.nombre}</h3>
          <p className="muted">{p.precio} USD</p>
          <button type="button" className="mock-buy shop">Comprar con shop Pay</button>
          <button type="button" className="mock-buy">Buy it now</button>
        </div>
      </div>
    </div>
  );
}

/** Ticket de punto de venta mock. */
export function MockPos() {
  return (
    <div className="mock-card">
      <h4>Punto de venta · Pedido {MOCK_PEDIDO.numero}</h4>
      <p className="muted small">{MOCK_PEDIDO.cliente}</p>
      <ul>
        {MOCK_PEDIDO.lineas.map((l) => (
          <li key={l.nombre}>
            <span>
              {l.cant} × {l.nombre}
            </span>
            <span>{l.total}</span>
          </li>
        ))}
      </ul>
      <p className="mock-total">
        <span>Total cobrado</span>
        <strong>{MOCK_PEDIDO.total}</strong>
      </p>
      <span className="badge badge-full">{MOCK_PEDIDO.estado}</span>
    </div>
  );
}

/** Publicación social comprable mock. */
export function MockSocial() {
  return (
    <div className="mock-card">
      <h4>@{MOCK_POST.tienda}</h4>
      <div className="mock-social-img">
        <Coffee size={56} />
      </div>
      <p className="muted small">{MOCK_POST.texto}</p>
      <p>
        <Heart size={14} style={{ verticalAlign: -2 }} /> <strong>{MOCK_POST.likes}</strong>
      </p>
      <button type="button" className="btn btn-primary btn-block">
        Comprar ahora
      </button>
    </div>
  );
}
