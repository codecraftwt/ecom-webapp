import { create } from 'zustand';

interface Toast {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

interface FeedbackState {
  toasts: Toast[];
  confirm: (ConfirmRequest & { resolve: (ok: boolean) => void }) | null;
}

export const useFeedbackStore = create<FeedbackState>(() => ({ toasts: [], confirm: null }));

let nextId = 1;

export function dismissToast(id: number): void {
  useFeedbackStore.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
}

function show(tone: Toast['tone'], message: string): void {
  nextId += 1;
  const id = nextId;
  useFeedbackStore.setState((s) => ({ toasts: [...s.toasts.slice(-3), { id, tone, message }] }));
  setTimeout(() => dismissToast(id), tone === 'error' ? 7000 : 3500);
}

export const toast = {
  success: (message: string) => show('success', message),
  error: (message: string) => show('error', message),
};

/** Resolves to true once the admin agrees. */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
  useFeedbackStore.getState().confirm?.resolve(false);
  return new Promise((resolve) => {
    useFeedbackStore.setState({
      confirm: {
        ...request,
        resolve: (ok) => {
          useFeedbackStore.setState({ confirm: null });
          resolve(ok);
        },
      },
    });
  });
}
