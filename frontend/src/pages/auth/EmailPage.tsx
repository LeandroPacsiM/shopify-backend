import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  confirmarVerificacionEmail,
  loginPaso2Trial,
  solicitarVerificacionEmail,
} from '../../features/auth/api';
import { useAuth } from '../../features/auth/AuthContext';
import AuthLayout from '../../shared/components/AuthLayout';
import { Banner, Btn, Field, TextInput } from '../../shared/components/ui';

interface EstadoLlegada {
  email?: string;
  password?: string;
}

export default function EmailPage() {
  const nav = useNavigate();
  const { guardarSesion } = useAuth();
  const llegada = (useLocation().state ?? {}) as EstadoLlegada;
  const [email, setEmail] = useState(llegada.email ?? '');
  // Solo memoria, viene del registro: permite entrar directo tras el código.
  const [password] = useState(llegada.password ?? '');
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Del registro el código ya va en camino: directo al código.
  const [enviado, setEnviado] = useState(!!llegada.email);
  const [entrando, setEntrando] = useState(false);

  async function onSolicitar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      await solicitarVerificacionEmail(email);
      setEnviado(true);
      setMsg('Si el correo existe, ya va en camino. Revisa también spam.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos enviar el correo');
    }
  }

  async function onConfirmar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      await confirmarVerificacionEmail(token);
      if (!password) {
        setMsg('¡Correo activado! Ahora entra desde el login.');
        return;
      }
      // Del registro: entra directo en modo trial (JWT mfa=pendiente).
      setEntrando(true);
      try {
        const tokens = await loginPaso2Trial(email, password);
        guardarSesion(tokens.accessToken, tokens.roles, email.trim().toLowerCase());
        nav('/tiendas/nueva', { replace: true });
      } finally {
        setEntrando(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ese código no es válido o venció');
    }
  }

  return (
    <AuthLayout
      titulo={llegada.email ? 'Ingresa tu código de verificación' : 'Activa tu correo'}
      subtitulo={
        llegada.email
          ? `Te lo enviamos a ${email}. Revisa también spam.`
          : 'Te enviamos un código para confirmar que eres tú'
      }
      pie={
        <>
          ¿Ya lo activaste?{' '}
          <Link to="/login" className="font-semibold text-brand">
            Inicia sesión
          </Link>
        </>
      }
    >
      {!enviado ? (
        <form onSubmit={onSolicitar}>
          <Field label="Correo electrónico">
            <TextInput
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tucorreo@ejemplo.com"
            />
          </Field>
          <Btn type="submit" variant="primary" className="w-full">
            Enviar código
          </Btn>
        </form>
      ) : (
        <form onSubmit={onConfirmar}>
          <p className="mt-0 text-xs text-subdued">
            Código enviado a <b>{email}</b>
          </p>
          <Field label="Código de activación">
            <TextInput
              required
              value={token}
              onChange={(e) => setToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Ej. 483920"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
            />
          </Field>
          <Btn type="submit" variant="primary" className="w-full" disabled={entrando}>
            {entrando ? 'Entrando…' : 'Activar mi cuenta'}
          </Btn>
        </form>
      )}
      {msg && <Banner kind="ok">{msg}</Banner>}
      {error && <Banner kind="error">{error}</Banner>}
    </AuthLayout>
  );
}
