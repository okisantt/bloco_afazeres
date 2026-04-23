import { CheckCircle, Info, XCircle } from 'lucide-react';
import { useToasts } from '../hooks/useToast';

const icons = {
  success: <CheckCircle size={15} className="text-emerald-500 shrink-0" />,
  error: <XCircle size={15} className="text-red-500 shrink-0" />,
  info: <Info size={15} className="text-blue-500 shrink-0" />,
};

export function ToastStack() {
  const toasts = useToasts();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-white border
            border-[var(--border)] shadow-lg text-sm text-[var(--text)] max-w-xs
            ${t.leaving ? 'toast-out' : 'toast-in'}`}
        >
          {icons[t.type]}
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
