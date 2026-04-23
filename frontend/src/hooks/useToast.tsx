import { createContext, useCallback, useContext, useRef, useState } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export type Toast = {
  id: number;
  msg: string;
  type: ToastType;
  leaving?: boolean;
};

type ToastCtx = {
  toasts: Toast[];
  toast: (msg: string, type?: ToastType) => void;
};

const Ctx = createContext<ToastCtx>({ toasts: [], toast: () => {} });

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const remove = useCallback((id: number) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 250);
  }, []);

  const toast = useCallback(
    (msg: string, type: ToastType = 'success') => {
      const id = nextId++;
      setToasts((t) => [...t, { id, msg, type }]);
      const timer = setTimeout(() => remove(id), 2800);
      timers.current.set(id, timer);
    },
    [remove],
  );

  return (
    <Ctx.Provider value={{ toasts, toast }}>
      {children}
    </Ctx.Provider>
  );
}

export function useToast() {
  return useContext(Ctx).toast;
}

export function useToasts() {
  return useContext(Ctx).toasts;
}
