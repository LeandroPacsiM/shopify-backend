import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginPaso1, loginPaso2, loginPaso2Trial } from '../../features/auth/api';
import { useAuth } from '../../features/auth/AuthContext';
import AuthLayout from '../../shared/components/AuthLayout';
import { Banner, Btn, Field, TextInput } from '../../shared/components/ui';

export default function LoginPage() {
  const nav = useNavigate();
  const { guardarSesion } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [codigo, setCodigo] = useState('');
  const [usaBackup, setUsaBackup] = useState(false);
  const [paso, setPaso] = useState<1 | 2>(1);
  const [enrolado, setEnrolado] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPaso1(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const ch = await loginPaso1(email, password);
      setEnrolado(ch.totpEnrolado);
      setPaso(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos verificar tus datos');
    } finally {
      setCargando(false);
    }
  }

  async function onPaso2(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const tokens = usaBackup
        ? await loginPaso2(email, password, { backupCode: codigo.trim() })
        : await loginPaso2(email, password, { codigo: codigo.trim() });
      guardarSesion(tokens.accessToken, tokens.roles, email.trim().toLowerCase());
      nav('/tienda', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'El código no coincide, intenta de nuevo');
    } finally {
      setCargando(false);
    }
  }

  async function onTrial() {
    setError(null);
    setCargando(true);
    try {
      const tokens = await loginPaso2Trial(email, password);
      guardarSesion(tokens.accessToken, tokens.roles, email.trim().toLowerCase());
      nav('/tiendas/nueva', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar la prueba');
    } finally {
      setCargando(false);
    }
  }

  return (
    <AuthLayout
      titulo={paso === 1 ? 'Inicia sesión' : enrolado ? 'Confirma que eres tú' : 'Empieza tu prueba'}
      subtitulo={
        paso === 1
          ? 'Accede a tu panel para gestionar tu tienda'
          : enrolado
            ? 'Ábrelo en tu app de autenticación'
            : 'Aún no activas la verificación en dos pasos. Entra, crea tu tienda y actívala cuando quieras.'
      }
      pie={
        <>
          ¿Aún no vendes?{' '}
          <Link to="/registro" className="font-semibold text-brand">
            Crea tu cuenta gratis
          </Link>{' '}
          ·{' '}
          <Link to="/password" className="font-semibold text-brand">
            Olvidé mi contraseña
          </Link>
        </>
      }
    >
      {paso === 1 ? (
        <form onSubmit={onPaso1}>
          <Field label="Correo electrónico">
            <TextInput
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tucorreo@ejemplo.com"
              autoComplete="username"
            />
          </Field>
          <Field label="Contraseña">
            <TextInput
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </Field>
          <Btn type="submit" variant="primary" className="w-full" disabled={cargando}>
            {cargando ? 'Verificando…' : 'Continuar'}
          </Btn>
        </form>
      ) : enrolado ? (
        <form onSubmit={onPaso2}>
          <Field
            label={usaBackup ? 'Código de respaldo' : 'Código de 6 dígitos'}
            hint="Ábrelo en tu app de autenticación."
          >
            <TextInput
              required
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder={usaBackup ? 'Ej. PZEXGNH4' : 'Ej. 123456'}
              inputMode={usaBackup ? 'text' : 'numeric'}
              autoComplete="one-time-code"
            />
          </Field>
          <label className="mb-3.5 flex flex-row items-center gap-2 text-sm font-normal">
            <input
              type="checkbox"
              checked={usaBackup}
              onChange={(e) => {
                setUsaBackup(e.target.checked);
                setCodigo('');
              }}
            />
            Usar un código de respaldo
          </label>
          <div className="flex gap-2.5">
            <Btn type="button" className="flex-1" disabled={cargando} onClick={() => setPaso(1)}>
              Atrás
            </Btn>
            <Btn type="submit" variant="primary" className="flex-1" disabled={cargando}>
              {cargando ? 'Entrando…' : 'Entrar a mi tienda'}
            </Btn>
          </div>
          <Btn type="button" className="mt-2.5 w-full" disabled={cargando} onClick={onTrial}>
            Seguir sin verificación (activarla después)
          </Btn>
        </form>
      ) : (
        <div>
          <p className="mt-0 text-xs text-subdued">
            Entrarás en modo prueba: podrás crear tu tienda y mirarla, pero para cobrar primero
            activa la verificación desde tu panel.
          </p>
          <Btn type="button" variant="primary" className="w-full" disabled={cargando} onClick={onTrial}>
            {cargando ? 'Entrando…' : 'Seguir sin verificación (activarla después)'}
          </Btn>
          <Btn type="button" className="mt-2.5 w-full" disabled={cargando} onClick={() => setPaso(1)}>
            Atrás
          </Btn>
        </div>
      )}
      {error && <Banner kind="error">{error}</Banner>}
    </AuthLayout>
  );
}
