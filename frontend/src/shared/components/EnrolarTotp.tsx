import { useState } from 'react';
import type { FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  confirmarEnrolamientoTotp,
  extraerSecretOtpauth,
  iniciarEnrolamientoTotp,
} from '../../features/auth/api';
import { useAuth } from '../../features/auth/AuthContext';

/** Enrolamiento TOTP en línea para sesiones trial: pide password, muestra QR y confirma. */
export default function EnrolarTotp({ email }: { email: string }) {
  const { refrescar } = useAuth();
  const [password, setPassword] = useState('');
  const [otpauth, setOtpauth] = useState('');
  const [codigo, setCodigo] = useState('');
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
      await confirmarEnrolamientoTotp(email, password, codigo);
      setListo(await refrescar());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ese código no coincide');
    } finally {
      setCargando(false);
    }
  }

  if (listo) return <p className="banner banner-ok">¡Verificación activada! Ya puedes vender. 🎉</p>;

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
