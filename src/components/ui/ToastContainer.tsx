import { useStudioStore, type ToastTone } from '../../store/useStudioStore';
import { CloseIcon } from './Icons';

const STRIPE_COLORS: Record<ToastTone, string> = {
  success: 'border-l-[3px] border-l-accent-green-text',
  info: 'border-l-[3px] border-l-accent-blue-info',
  error: 'border-l-[3px] border-l-accent-red',
};

export function ToastContainer() {
  const toasts = useStudioStore((s) => s.toasts);
  const dismissToast = useStudioStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-lg left-1/2 -translate-x-1/2 z-50 flex flex-col gap-sm max-w-[420px] w-[calc(100%-32px)] pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start justify-between gap-md bg-canvas border border-hairline rounded-md py-sm px-lg shadow-elevated text-body-sm text-ink ${STRIPE_COLORS[toast.tone]}`}
        >
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Tutup notifikasi"
            className="text-mute hover:text-ink shrink-0 mt-xxs"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
