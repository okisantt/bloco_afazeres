import { CircleAlert, CircleCheck } from 'lucide-react';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

type Toast = { text: string; bad?: boolean; undo?: () => void };
const ToastContext = createContext<(toast: Toast) => void>(() => {});

/** toast({ text }) avisa; com `undo` mostra Desfazer; com `bad` vira erro. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((next: Toast) => {
    clearTimeout(timer.current);
    setToast(next);
    timer.current = setTimeout(() => setToast(null), next.undo ? 6000 : 2800);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
        {toast && (
          <div className="enter pointer-events-auto flex items-center gap-3 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-on-accent shadow-xl">
            {toast.bad ? <CircleAlert size={16} aria-hidden /> : <CircleCheck size={16} aria-hidden />}
            {toast.text}
            {toast.undo && <button type="button" className="rounded-md px-2 py-0.5 font-semibold underline underline-offset-2" onClick={() => { toast.undo?.(); setToast(null); }}>Desfazer</button>}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/** Roda uma ação e mostra o erro do servidor, se houver. */
export function useAction() {
  const toast = useToast();
  return useCallback(async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      toast({ text: (error as Error).message, bad: true });
    }
  }, [toast]);
}
