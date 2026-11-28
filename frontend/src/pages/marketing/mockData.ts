export interface MockProducto {
  id: number;
  nombre: string;
  precio: string;
  color: string;
  inicial: string;
}

export const MOCK_PRODUCTOS: MockProducto[] = [
  { id: 1, nombre: 'Tabla Circuit Amptek', precio: '$500.00', color: '#0f766e', inicial: 'C' },
  { id: 2, nombre: 'Casaca Andina Pro', precio: '$129.99', color: '#7c3aed', inicial: 'A' },
  { id: 3, nombre: 'Zapatillas Litoral', precio: '$89.50', color: '#db2777', inicial: 'Z' },
];

export const MOCK_PEDIDO = {
  numero: '#1001',
  cliente: 'María Quispe',
  total: '$219.49',
  estado: 'Pagado',
  lineas: [
    { nombre: 'Casaca Andina Pro', cant: 1, total: '$129.99' },
    { nombre: 'Zapatillas Litoral', cant: 1, total: '$89.50' },
  ],
};

export const MOCK_POST = {
  tienda: 'cafe.andino',
  likes: '12.4 mil',
  texto: 'Nueva cosecha ya disponible ☕ Compra directo desde el post',
};
