import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";

const ToastContext = createContext({ showToast: () => {} });

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((message, type = "success") => {
    const text = String(message || "").trim();
    if (!text) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((items) => [...items.slice(-3), { id, message: text, type }]);
    timers.current.set(id, window.setTimeout(() => dismiss(id), 4500));
  }, [dismiss]);

  useEffect(() => {
    const onApiError = (event) => showToast(event.detail?.message || "Request failed", "error");
    window.addEventListener("high-custom:api-error", onApiError);
    return () => window.removeEventListener("high-custom:api-error", onApiError);
  }, [showToast]);

  return <ToastContext.Provider value={{ showToast }}>
    {children}
    <div className="app-toast-region" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => {
        const Icon = toast.type === "success" ? CheckCircle2 : toast.type === "error" ? CircleAlert : Info;
        return <div className={`app-toast app-toast--${toast.type}`} key={toast.id} role="status">
          <Icon size={20} />
          <span>{toast.message}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => dismiss(toast.id)}><X size={17} /></button>
        </div>;
      })}
    </div>
  </ToastContext.Provider>;
}

export function useToast() {
  return useContext(ToastContext);
}
