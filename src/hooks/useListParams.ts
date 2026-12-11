import { useSearchParams } from 'react-router-dom';

export interface ListParams {
  get: (key: string) => string;
  /** Changes filters and goes back to the first page. Empty values remove the filter. */
  set: (values: Record<string, string | undefined>) => void;
  setPage: (page: number) => void;
  toggleSort: (key: string) => void;
  clear: () => void;
  sort: string;
  /** Everything the API needs, ready to append to a list path. */
  query: string;
  /** The same without paging, for exports. */
  filterQuery: string;
}

/**
 * List filters live in the address bar, so a filtered list can be bookmarked, shared and linked
 * to from the dashboard, and Back returns to it.
 */
export function useListParams(defaults: Record<string, string> = {}): ListParams {
  const [params, setParams] = useSearchParams();

  const get = (key: string) => params.get(key) ?? defaults[key] ?? '';

  function update(values: Record<string, string | undefined>, resetPage: boolean) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (resetPage) next.delete('page');
        for (const [key, value] of Object.entries(values)) {
          // A default has to be overwritten with an empty value, not just removed.
          if (value || defaults[key]) next.set(key, value ?? '');
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  }

  const merged = new URLSearchParams(params);
  for (const [key, value] of Object.entries(defaults)) {
    if (!merged.has(key)) merged.set(key, value);
  }
  for (const [key, value] of [...merged]) {
    if (!value) merged.delete(key);
  }
  merged.delete('tab');
  const query = merged.toString();
  merged.delete('page');
  merged.delete('limit');

  const sort = get('sort');
  return {
    get,
    set: (values) => update(values, true),
    setPage: (page) => update({ page: page > 1 ? String(page) : undefined }, false),
    toggleSort: (key) => update({ sort: sort === `-${key}` ? key : `-${key}` }, true),
    clear: () =>
      setParams((current) => {
        const next = new URLSearchParams();
        for (const key of ['tab', 'limit', 'sort']) {
          const value = current.get(key);
          if (value) next.set(key, value);
        }
        return next;
      }),
    sort,
    query,
    filterQuery: merged.toString(),
  };
}
