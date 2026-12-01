import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registroAdministrativo } from '../../features/auth/api';
import AuthLayout from '../../shared/components/AuthLayout';
import { Banner, Btn, Field, TextInput } from '../../shared/components/ui';

export default function RegistroPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      await registroAdministrativo({ email, password, nombre, apellido });
      // Al código directo: el correo de verificación ya va en camino.
      // Password solo en memoria (router state), nunca en URL ni storage.
      nav('/email', {
        state: { email: email.trim().toLowerCase(), password },
        replace: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos crear tu cuenta');
    } finally {
      setCargando(false);
    }
  }

  return (
    <AuthLayout
      titulo="Crea tu cuenta"
      sinNavbarDesktop
      subtitulo="Gratis por 3 días. Sin tarjeta, cancela cuando quieras."
      pie={
        <>
          ¿Ya vendes con nosotros?{' '}
          <Link to="/login" className="font-semibold text-brand">
            Inicia sesión
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        <div className="flex gap-2.5">
          <div className="flex-1">
            <Field label="Nombre">
              <TextInput
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ana"
                autoComplete="given-name"
              />
            </Field>
          </div>
          <div className="flex-1">
            <Field label="Apellido">
              <TextInput
                value={apellido}
                onChange={(e) => setApellido(e.target.value)}
                placeholder="Pérez"
                autoComplete="family-name"
              />
            </Field>
          </div>
        </div>
        <Field label="Correo electrónico">
          <TextInput
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tucorreo@ejemplo.com"
            autoComplete="email"
          />
        </Field>
        <Field label="Contraseña">
          <TextInput
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 8 caracteres"
            autoComplete="new-password"
          />
        </Field>
        <Btn type="submit" variant="primary" className="w-full" disabled={cargando}>
          {cargando ? 'Creando…' : 'Crear cuenta gratis'}
        </Btn>
      </form>
      {error && <Banner kind="error">{error}</Banner>}
    </AuthLayout>
  );
}
