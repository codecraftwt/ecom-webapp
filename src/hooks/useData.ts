import {
  keepPreviousData,
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useState } from 'react';
import { apiGet, errorMessage } from '../lib/api';
import { plural } from '../lib/format';
import { confirmAction, toast } from '../stores/feedbackStore';
import type { BulkResult, Paginated } from '../types/platform';

/** One page of a list. The previous page stays visible while the next one loads. */
export function useList<T, Extra = object>(key: string, path: string, query: string) {
  return useQuery({
    queryKey: [key, 'list', path, query],
    queryFn: () => apiGet<Paginated<T> & Extra>(`${path}?${query}`),
    placeholderData: keepPreviousData,
  });
}

export function useResource<T>(key: QueryKey, path: string, enabled = true) {
  return useQuery({ queryKey: key, queryFn: () => apiGet<T>(path), enabled });
}

/** A write: reports the outcome and refreshes every list it affects. */
export function useAction<Output, Input = void>(options: {
  run: (input: Input) => Promise<Output>;
  success?: string | ((output: Output, input: Input) => string | undefined);
  refresh: string[];
  onDone?: (output: Output, input: Input) => void;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: options.run,
    onSuccess: (output, input) => {
      for (const key of options.refresh) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      const message =
        typeof options.success === 'function' ? options.success(output, input) : options.success;
      if (message) toast.success(message);
      options.onDone?.(output, input);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export function reportBulk(result: BulkResult, noun: string, many?: string): string | undefined {
  if (result.failed.length > 0) {
    const reasons = [...new Set(result.failed.map((f) => f.message))];
    toast.error(
      `${plural(result.failed.length, noun, many)} skipped: ${reasons.slice(0, 2).join('; ')}`,
    );
  }
  return result.updated > 0 ? `${plural(result.updated, noun, many)} updated` : undefined;
}

/** Ticked rows. Moving to other results drops them, so an action never hits unseen rows. */
export function useSelection(scope: string) {
  const [state, setState] = useState<{ scope: string; ids: string[] }>({ scope, ids: [] });
  const ids = state.scope === scope ? state.ids : [];
  return {
    ids,
    set: (next: string[]) => setState({ scope, ids: next }),
    clear: () => setState({ scope, ids: [] }),
  };
}

export async function confirmDelete(what: string, message = "This can't be undone.") {
  return confirmAction({ title: `Delete ${what}?`, message, confirmLabel: 'Delete', danger: true });
}
