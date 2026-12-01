import type { InputHTMLAttributes, ReactNode } from 'react';

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="mb-3.5 flex flex-col gap-1.5 text-sm">
      <span className="font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="text-xs font-normal text-subdued">{hint}</span>}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="rounded-lg border border-[#c9ccd1] bg-white px-3 py-2.5 text-[15px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
    />
  );
}

export function Btn({
  children,
  variant = 'secondary',
  className = '',
  ...rest
}: {
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-default disabled:opacity-60';
  const styles =
    variant === 'primary'
      ? 'bg-brand text-white hover:bg-brand-dark'
      : 'border border-[#c9ccd1] bg-white text-ink hover:bg-[#f1f2f4]';
  return (
    <button {...rest} className={`${base} ${styles} ${className}`}>
      {children}
    </button>
  );
}

export function Banner({ kind, children }: { kind: 'error' | 'ok'; children: ReactNode }) {
  return (
    <p
      className={
        kind === 'error'
          ? 'mt-3.5 rounded-lg border border-[#f5c6c0] bg-[#fdecea] p-2.5 text-[13px] text-[#8f1d0b]'
          : 'mt-3.5 rounded-lg border border-[#bfe3cd] bg-[#e6f4ea] p-2.5 text-[13px] text-[#0a5c2f]'
      }
    >
      {children}
    </p>
  );
}
