import { Check } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

const TONES = {
  primary: 'bg-accent text-on-accent hover:opacity-85',
  outline: 'border border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
  ghost: 'text-ink-3 hover:bg-sunken hover:text-ink',
  danger: 'text-ink-3 hover:bg-bad-soft hover:text-bad',
} as const;

export function Button({ tone = 'primary', className = '', ...props }: ComponentProps<'button'> & { tone?: keyof typeof TONES }) {
  return <button type="button" className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${TONES[tone]} ${className}`} {...props} />;
}

export function IconButton({ label, tone = 'ghost', className = '', ...props }: ComponentProps<'button'> & { label: string; tone?: 'ghost' | 'danger' }) {
  return <button type="button" aria-label={label} title={label} className={`grid size-8 shrink-0 place-items-center rounded-lg transition ${TONES[tone]} ${className}`} {...props} />;
}

export function Page({ title, description, action, children }: { title: string; description: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-7 sm:px-8 sm:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-ink-3">{description}</p>
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function Chip({ active, children, ...props }: ComponentProps<'button'> & { active: boolean }) {
  return <button type="button" aria-pressed={active} className="min-h-8 whitespace-nowrap rounded-full bg-sunken px-3 text-xs font-medium text-ink-2 transition hover:text-ink aria-pressed:bg-accent aria-pressed:text-on-accent" {...props}>{children}</button>;
}

const BADGES = { neutral: 'bg-sunken text-ink-2', good: 'bg-good-soft text-good', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad' } as const;
export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof BADGES; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${BADGES[tone]}`}>{children}</span>;
}

export function Checkbox({ checked, label, round = false, onChange }: { checked: boolean; label: string; round?: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative grid size-5 shrink-0 place-items-center border-2 border-line-strong transition after:absolute after:-inset-2.5 hover:border-ink-2 active:scale-90 aria-checked:border-emerald-600 aria-checked:bg-emerald-600 aria-checked:text-white ${round ? 'rounded-full' : 'rounded-md'}`}
    >
      {checked && <Check size={13} strokeWidth={3.5} aria-hidden />}
    </button>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-xs font-medium text-ink-3"><span className="mb-1 block">{label}</span>{children}</label>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="py-16 text-center"><p className="font-medium text-ink-2">{title}</p>{children && <p className="mx-auto mt-1 max-w-xs text-sm text-ink-3">{children}</p>}</div>;
}

export function Loading() {
  return <div role="status" aria-label="Carregando" className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="card h-16 animate-pulse bg-sunken" />)}</div>;
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div role="alert" className="card px-6 py-10 text-center"><p className="font-medium">{message}</p><Button tone="outline" className="mt-4" onClick={onRetry}>Tentar de novo</Button></div>;
}
