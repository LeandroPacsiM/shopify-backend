import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  confirmarEnrolamientoTotp,
  extraerSecretOtpauth,
  iniciarEnrolamientoTotp,
} from '../../features/auth/api';
import AuthLayout from '../../shared/components/AuthLayout';
import { Banner, Btn, Field, TextInput } from '../../shared/components/ui';

export default function TotpPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpauth, setOtpauth] = useState('');
  const [codigo, setCodigo] = useState('');
  const [backups, setBackups] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const secret = otpauth ? extraerSecretOtpauth(otpauth) : '';

  async function onIniciar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBackups([]);
    setCargando(true);
    try {
      const url = await iniciarEnrolamientoTotp(email, password);
      setOtpauth(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos generar tu código QR');
    } finally {
      setCargando(false);
    }
  }

  async function onConfirmar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const r = await confirmarEnrolamientoTotp(email, password, codigo);
      setBackups(r.backupCodes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ese código no coincide, intenta de nuevo');
    } finally {
      setCargando(false);
    }
  }

  return (
    <AuthLayout
      titulo="Protege tu cuenta"
      subtitulo="Activa la verificación en dos pasos con tu celular"
      pie={
        <>
          ¿Ya la activaste?{' '}
          <Link to="/login" className="font-semibold text-brand">
            Entrar a mi tienda
          </Link>
        </>
      }
    >
      {!otpauth ? (
        <form onSubmit={onIniciar}>
          <Field label="Correo electrónico">
            <TextInput
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tucorreo@ejemplo.com"
            />
          </Field>
          <Field label="Contraseña">
            <TextInput
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </Field>
          <Btn type="submit" variant="primary" className="w-full" disabled={cargando}>
            {cargando ? 'Generando…' : 'Mostrar mi código QR'}
          </Btn>
        </form>
      ) : backups.length === 0 ? (
        <form onSubmit={onConfirmar}>
          <p className="mt-0 text-xs text-subdued">
            1. Escanea este QR con Google Authenticator o similar.
          </p>
          <div className="flex justify-center rounded-lg border border-dashed border-[#c9ccd1] bg-white p-4">
            <QRCodeSVG value={otpauth} size={190} />
          </div>
          <Field label="2. Escribe el código de 6 dígitos que ves en la app">
            <TextInput
              required
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Ej. 123456"
              inputMode="numeric"
              autoComplete="one-time-code"
            />
          </Field>
          {secret && (
            <p className="text-xs text-subdued">
              ¿Sin cámara? Añade manual esta clave:{' '}
              <code className="font-mono text-xs">{secret}</code>
            </p>
          )}
          <Btn type="submit" variant="primary" className="w-full" disabled={cargando}>
            {cargando ? 'Verificando…' : 'Activar protección'}
          </Btn>
        </form>
      ) : (
        <>
          <Banner kind="ok">¡Cuenta protegida! 🎉 Guarda estos códigos de respaldo.</Banner>
          <ul className="columns-2 font-mono text-[13px]">
            {backups.map((b) => (
              <li key={b} className="mb-1 break-inside-avoid">
                {b}
              </li>
            ))}
          </ul>
          <Link
            to="/login"
            className="mt-3.5 block rounded-lg bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white"
          >
            Entrar a mi tienda
          </Link>
        </>
      )}
      {error && <Banner kind="error">{error}</Banner>}
    </AuthLayout>
  );
}
