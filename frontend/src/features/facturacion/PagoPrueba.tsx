import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { loadStripe, type Stripe } from '@stripe/stripe-js';

/** pk del cobro del plan: env de build si existe; si no, la pide al
 * backend (runtime), igual que la pk por tienda del checkout. */
const PK_EMBED = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined)?.trim() || '';
let cachePk: string | null = null;
let promesaStripe: Promise<Stripe | null> | null = null;

async function clavePublica(): Promise<string> {
  if (PK_EMBED) return PK_EMBED;
  if (cachePk != null) return cachePk;
  try {
    const r = await fetch('/api/config/facturacion');
    if (r.ok) {
      const j = (await r.json()) as { clavePublica?: string };
      cachePk = (j.clavePublica ?? '').trim();
    } else {
      cachePk = '';
    }
  } catch {
    cachePk = '';
  }
  return cachePk;
}

function stripe() {
  if (!promesaStripe) {
    promesaStripe = clavePublica().then((pk) => (pk ? loadStripe(pk) : null));
  }
  return promesaStripe;
}

/** Pagar la suscripción pendiente con tarjeta de prueba (4242…).
 * Usa Payment Element + `confirmPayment` (doc vigente de Stripe para
 * suscripciones: el secreto es `latest_invoice.confirmation_secret`). */
export default function PagoPrueba({
  clientSecret,
  email,
  onActiva,
}: {
  clientSecret: string;
  email: string | null;
  onActiva: () => void;
}) {
  const refTarjeta = useRef<HTMLDivElement>(null);
  const refElements = useRef<{ unmount: () => void } | null>(null);
  const refStripeElements = useRef<import('@stripe/stripe-js').StripeElements | null>(null);
  const [lista, setLista] = useState(false);
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pk, setPk] = useState<string | null>(null);

  useEffect(() => {
    let viva = true;
    clavePublica().then((k) => {
      if (viva) setPk(k);
    });
    return () => {
      viva = false;
    };
  }, []);

  useEffect(() => {
    let viva = true;
    setLista(false);
    setError(null);
    refElements.current?.unmount();
    refElements.current = null;
    refStripeElements.current = null;
    if (!pk) return;
    stripe().then((s) => {
      if (!viva || !s || !refTarjeta.current) return;
      const elements = s.elements({ clientSecret });
      const payment = elements.create('payment');
      payment.mount(refTarjeta.current);
      refElements.current = payment;
      refStripeElements.current = elements;
      setLista(true);
    });
    return () => {
      viva = false;
      refElements.current?.unmount();
      refElements.current = null;
      refStripeElements.current = null;
    };
  }, [clientSecret, pk]);

  async function onPagar(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const elements = refStripeElements.current;
    if (!elements) {
      setError('Stripe aún no cargó. Revisa tu conexión.');
      return;
    }
    setPagando(true);
    try {
      const { error: submitError } = await elements.submit();
      if (submitError) {
        setError(submitError.message ?? 'Revisa los datos de la tarjeta.');
        return;
      }
      const s = await stripe();
      if (!s) {
        setError('Stripe aún no cargó. Revisa tu conexión.');
        return;
      }
      const r = await s.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: window.location.href,
          ...(email ? { receipt_email: email } : {}),
        },
        redirect: 'if_required',
      });
      if (r.error) {
        setError(r.error.message ?? 'La tarjeta fue rechazada.');
        return;
      }
      onActiva();
    } finally {
      setPagando(false);
    }
  }

  if (pk === null) {
    return <p className="mt-3 text-[13px] text-[#565d6d]">Preparando el pago…</p>;
  }

  if (!pk) {
    return (
      <p className="mt-3 rounded-[10px] bg-[#f3f3f3] p-[10px] text-[13px] text-[#565d6d]">
        Esta tienda no tiene llave pública de Stripe configurada (variable{' '}
        <span className="font-mono">STRIPE_PUBLISHABLE_KEY</span> del backend o{' '}
        <span className="font-mono">VITE_STRIPE_PUBLISHABLE_KEY</span> del front). Sin ella no se
        puede mostrar el formulario de tarjeta.
      </p>
    );
  }

  return (
    <form onSubmit={onPagar} className="mt-3 flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-[13px] font-semibold text-[#303030]">
        Tarjeta de prueba
        <span className="rounded-[10px] border border-[#e8e8ed] bg-white p-2">
          <span ref={refTarjeta} className="block min-h-[20px]" />
        </span>
        <span className="text-[12px] font-normal text-[#6d7175]">
          Usa <span className="font-mono">4242 4242 4242 4242</span>, cualquier fecha futura y
          cualquier CVC.
        </span>
      </label>
      {!lista && <p className="text-[13px] text-[#565d6d]">Cargando formulario seguro…</p>}
      {error && <p className="text-[13px] font-semibold text-[#d72c0d]">{error}</p>}
      <button
        type="submit"
        disabled={pagando || !lista}
        className="w-fit rounded-[10px] bg-[#303030] px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50"
      >
        {pagando ? 'Procesando pago…' : 'Pagar suscripción'}
      </button>
    </form>
  );
}
