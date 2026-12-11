import { CheckCircle2, X, XCircle } from 'lucide-react';
import { dismissToast, useFeedbackStore } from '../../stores/feedbackStore';
import { IconButton } from './controls';
import { Modal } from './layout';

/** Draws toasts and confirmations. Mounted once, above everything else. */
export function FeedbackHost() {
  const { toasts, confirm } = useFeedbackStore();
  return (
    <>
      {confirm ? (
        <Modal
          title={confirm.title}
          onClose={() => confirm.resolve(false)}
          onSubmit={() => confirm.resolve(true)}
          submitLabel={confirm.confirmLabel ?? 'Continue'}
          danger={confirm.danger}
        >
          <p className="text-sm text-[var(--color-text-muted)]">{confirm.message}</p>
        </Modal>
      ) : null}
      <div
        aria-live="polite"
        className="fixed right-4 bottom-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-pop-in flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] p-3.5 text-sm shadow-[var(--shadow-pop)]"
          >
            {t.tone === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error)]" />
            )}
            <span className="min-w-0 flex-1 break-words">{t.message}</span>
            <IconButton icon={X} label="Dismiss" onClick={() => dismissToast(t.id)} />
          </div>
        ))}
      </div>
    </>
  );
}
