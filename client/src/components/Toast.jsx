import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function ToastContainer({ toasts }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type || 'info'}`}>
          {t.type === 'success' && <CheckCircle2 size={17} />}
          {t.type === 'error' && <AlertCircle size={17} />}
          {t.type !== 'success' && t.type !== 'error' && <Info size={17} />}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
