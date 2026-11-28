import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  confirmarEnrolamientoTotp,
  extraerSecretOtpauth,
  iniciarEnrolamientoTotp,
} from '../../features/auth/api';
import { useAuth } from '../../features/auth/AuthContext';

/** Enrolamiento TOTP en línea para sesiones trial: pide password, muestra QR y confirma. */
export default function EnrolarTotp({
  email,
  onCompletado,
}: {
  email: string;
  /** Si se pasa, el componente no muestra los códigos de respaldo: los entrega
   * aquí para que el padre los muestre de forma persistente. */
  onCompletado?: (backupCodes: string[]) => void;
}) {
  const { refrescar } = useAuth();
  const [password, setPassword] = useState('');
  const [otpauth, setOtpauth] = useState('');
  const [codigo, setCodigo] = useState('');
  const [backups, setBackups] = useState<string[]>([]);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onGenerar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      setOtpauth(await iniciarEnrolamientoTotp(email, password));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos generar el QR');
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
      setListo(await refrescar());
      if (onCompletado) {
        onCompletado(r.backupCodes);
      } else {
        setBackups(r.backupCodes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ese código no coincide');
    } finally {
      setCargando(false);
    }
  }

  if (listo) {
    if (onCompletado) {
      return <p className="banner banner-ok">¡Verificación activada! Ya puedes usar tu cuenta.</p>;
    }
    return (
      <>
        <p className="banner banner-ok">¡Verificación activada! Ya puedes usar tu cuenta. 🎉</p>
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
    );
  }

  if (!otpauth) {
    return (
      <form onSubmit={onGenerar}>
        <label className="field">
          <span>Confirma tu contraseña</span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={cargando} style={{ width: 'auto' }}>
          {cargando ? 'Generando…' : 'Mostrar mi QR'}
        </button>
        {error && <p className="banner banner-error">{error}</p>}
      </form>
    );
  }

  return (
    <form onSubmit={onConfirmar}>
      <p className="muted small" style={{ marginTop: 0 }}>
        Escanea este QR con tu app de autenticación ({extraerSecretOtpauth(otpauth) || 'clave manual disponible'}).
      </p>
      <div className="qr-box" style={{ maxWidth: 240 }}>
        <QRCodeSVG value={otpauth} size={190} />
      </div>
      <label className="field" style={{ marginTop: 14, maxWidth: 280 }}>
        <span>Código de 6 dígitos</span>
        <input
          required
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="Ej. 123456"
          inputMode="numeric"
          autoComplete="one-time-code"
        />
      </label>
      <button type="submit" className="btn btn-primary" disabled={cargando} style={{ width: 'auto' }}>
        {cargando ? 'Verificando…' : 'Activar verificación'}
      </button>
      {error && <p className="banner banner-error">{error}</p>}
    </form>
  );
}
