import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { confirmarResetPassword, solicitarResetPassword } from '../../features/auth/api';
import AuthLayout from '../../shared/components/AuthLayout';
import { Banner, Btn, Field, TextInput } from '../../shared/components/ui';

export default function PasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [nueva, setNueva] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  async function onSolicitar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      await solicitarResetPassword(email);
      setEnviado(true);
      setMsg('Si el correo existe, te enviamos instrucciones. El enlace vale 60 minutos.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos procesar tu solicitud');
    }
  }

  async function onConfirmar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      await confirmarResetPassword(token, nueva);
      setMsg('Contraseña actualizada. Inicia sesión con la nueva.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ese enlace no es válido o venció');
    }
  }

  return (
    <AuthLayout
      titulo="Recupera tu acceso"
      sinNavbarDesktop
      subtitulo="Te ayudamos a volver a tu tienda en un minuto"
      pie={
        <>
          ¿La recordaste?{' '}
          <Link to="/login" className="font-semibold text-brand">
            Volver a iniciar sesión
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
            Enviar instrucciones
          </Btn>
        </form>
      ) : (
        <form onSubmit={onConfirmar}>
          <Field label="Código del correo">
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
          <Field label="Nueva contraseña">
            <TextInput
              type="password"
              required
              minLength={8}
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              autoComplete="new-password"
            />
          </Field>
          <Btn type="submit" variant="primary" className="w-full">
            Guardar contraseña
          </Btn>
        </form>
      )}
      {msg && <Banner kind="ok">{msg}</Banner>}
      {error && <Banner kind="error">{error}</Banner>}
    </AuthLayout>
  );
}
