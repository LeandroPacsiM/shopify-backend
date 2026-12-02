import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { VitrinaLayout } from '../vitrina/VitrinaLayout';
import ClientesPage from '../pages/admin/ClientesPage';
import ChatPage from '../pages/admin/ChatPage';
import PlataformaAdminPage from '../pages/admin/PlataformaAdminPage';
import InformesPage from '../pages/admin/InformesPage';
import PedidosAdminPage from '../pages/admin/PedidosAdminPage';
import ConfiguracionPage from '../pages/admin/ConfiguracionPage';
import SeguridadPage from '../pages/admin/SeguridadPage';
import AyudaPage from '../pages/admin/AyudaPage';
import SucursalesPage from '../pages/admin/SucursalesPage';
import PagosPage from '../pages/admin/PagosPage';
import TemasPage from '../pages/admin/TemasPage';
import CrearTiendaPage from '../pages/admin/CrearTiendaPage';
import EquipoPage from '../pages/admin/EquipoPage';
import GuiaPage from '../pages/admin/GuiaPage';
import ElegirPlanPage from '../pages/admin/ElegirPlanPage';
import PlanPage from '../pages/admin/PlanPage';
import ColeccionesPage from '../pages/admin/ColeccionesPage';
import InventarioPage from '../pages/admin/InventarioPage';
import ProductoDetallePage from '../pages/admin/ProductoDetallePage';
import ProductoNuevoPage from '../pages/admin/ProductoNuevoPage';
import ProductosPage from '../pages/admin/ProductosPage';
import TiendasPage from '../pages/TiendasPage';
import CarritoPage from '../pages/tienda/CarritoPage';
import CheckoutPage from '../pages/checkout/CheckoutPage';
import CuentaPage from '../pages/tienda/CuentaPage';
import PedidosPage from '../pages/tienda/PedidosPage';
import GuardadosPage from '../pages/tienda/GuardadosPage';
import InfoPage from '../pages/tienda/InfoPage';
import ProductoPage from '../pages/tienda/ProductoPage';
import TiendaPage from '../pages/tienda/TiendaPage';
import CatalogoPage from '../pages/tienda/CatalogoPage';
import { ClienteAuthProvider } from '../features/cliente/ClienteAuthContext';
import InvitacionPage from '../pages/InvitacionPage';
import EmailPage from '../pages/auth/EmailPage';
import LoginPage from '../pages/auth/LoginPage';
import PasswordPage from '../pages/auth/PasswordPage';
import RegistroPage from '../pages/auth/RegistroPage';
import TotpPage from '../pages/auth/TotpPage';
import LandingPage from '../pages/marketing/LandingPage';
import TiendasCatalogoPage from '../pages/marketing/TiendasCatalogoPage';
import NosotrosPage from '../pages/marketing/NosotrosPage';
import ContactoPage from '../pages/marketing/ContactoPage';
import { RequireAuth } from './guards';

/**
 * Un solo SPA, tres superficies (diagramas/01):
 * `/` landing comerciante · `/login…` auth staff · `/tienda…` gestión de tienda.
 * Storefront `/t/:slug` y checkout aislado quedan para su feature.
 */
export default function Router() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/catalogo" element={<TiendasCatalogoPage />} />
      <Route path="/nosotros" element={<NosotrosPage />} />
      <Route path="/contacto" element={<ContactoPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegistroPage />} />
      <Route path="/email" element={<EmailPage />} />
      <Route path="/password" element={<PasswordPage />} />
      <Route path="/totp" element={<TotpPage />} />
      <Route path="/invitacion" element={<InvitacionPage />} />
      <Route
        path="/tiendas"
        element={
          <RequireAuth>
            <TiendasPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tiendas/nueva"
        element={
          <RequireAuth>
            <CrearTiendaPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda"
        element={
          <RequireAuth>
            <GuiaPage />
          </RequireAuth>
        }
      />
      <Route path="/tienda/guia" element={<Navigate to="/tienda" replace />} />
      <Route
        path="/tienda/equipo"
        element={
          <RequireAuth>
            <EquipoPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/configuracion"
        element={
          <RequireAuth>
            <ConfiguracionPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/configuracion/sucursales"
        element={
          <RequireAuth>
            <SucursalesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/configuracion/seguridad"
        element={
          <RequireAuth>
            <SeguridadPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/pagos"
        element={
          <RequireAuth>
            <PagosPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/pedidos"
        element={
          <RequireAuth>
            <PedidosAdminPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/clientes"
        element={
          <RequireAuth>
            <ClientesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/chat"
        element={
          <RequireAuth>
            <ChatPage />
          </RequireAuth>
        }
      />
      <Route
        path="/plataforma"
        element={
          <RequireAuth>
            <PlataformaAdminPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/informes"
        element={
          <RequireAuth>
            <InformesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/temas"
        element={
          <RequireAuth>
            <TemasPage />
          </RequireAuth>
        }
      />
      {/* Sin auth por ahora: vista previa de la guía */}
      <Route path="/tienda/guia" element={<GuiaPage />} />
      <Route
        path="/tienda/ayuda"
        element={
          <RequireAuth>
            <AyudaPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/productos"
        element={
          <RequireAuth>
            <ProductosPage />
          </RequireAuth>
        }
      />
      <Route path="/tienda/productos/nuevo" element={<ProductoNuevoPage />} />
      <Route
        path="/tienda/productos/:id"
        element={
          <RequireAuth>
            <ProductoDetallePage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/inventario"
        element={
          <RequireAuth>
            <InventarioPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/colecciones"
        element={
          <RequireAuth>
            <ColeccionesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/plan"
        element={
          <RequireAuth>
            <PlanPage />
          </RequireAuth>
        }
      />
      <Route
        path="/tienda/plan/elegir"
        element={
          <RequireAuth>
            <ElegirPlanPage />
          </RequireAuth>
        }
      />
      {/* Vitrina pública Gummi (sin auth) + bolsa + cuenta CUSTOMER */}
      <Route
        path="/checkout/:slug"
        element={
          <ClienteAuthProvider>
            <CheckoutPage />
          </ClienteAuthProvider>
        }
      />
      {/* Storefront con layout persistente: la tienda/sesión se cargan una
       * sola vez y el header/tabs nunca se desmontan al navegar. */}
      <Route
        path="/t/:slug"
        element={
          <ClienteAuthProvider>
            <VitrinaLayout />
          </ClienteAuthProvider>
        }
      >
        <Route index element={<TiendaPage />} />
        <Route path="tienda" element={<CatalogoPage />} />
        <Route path="producto/:productoSlug" element={<ProductoPage />} />
        <Route path="carrito" element={<CarritoPage />} />
        <Route path="guardados" element={<GuardadosPage />} />
        <Route path="cuenta" element={<CuentaPage />} />
        <Route path="pedidos" element={<PedidosPage />} />
        {(['nosotros', 'contacto', 'devoluciones'] as const).map((s) => (
          <Route key={s} path={s} element={<InfoPage seccion={s} />} />
        ))}
      </Route>
      {/* URL inválida dentro de una tienda: vuelve a SU home (no a la
       * landing de la plataforma, que desorientaría al comprador). */}
      <Route path="/t/:slug/*" element={<VolverATienda />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

/** Redirige cualquier ruta suelta bajo `/t/:slug` al home del storefront. */
function VolverATienda() {
  const { slug = '' } = useParams();
  return <Navigate to={`/t/${slug}`} replace />;
}
