import { useThemeStore } from '../stores/themeStore';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date where the store is, which may differ from where the admin is. */
export function storeToday(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: useThemeStore.getState().store?.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export interface DatePreset {
  id: string;
  label: string;
  range: () => { from: string; to: string };
}

const lastDays = (days: number) => () => {
  const to = storeToday();
  return { from: addDays(to, 1 - days), to };
};

export const DATE_PRESETS: DatePreset[] = [
  { id: 'today', label: 'Today', range: lastDays(1) },
  {
    id: 'yesterday',
    label: 'Yesterday',
    range: () => {
      const day = addDays(storeToday(), -1);
      return { from: day, to: day };
    },
  },
  { id: '7d', label: 'Last 7 days', range: lastDays(7) },
  { id: '30d', label: 'Last 30 days', range: lastDays(30) },
  { id: '90d', label: 'Last 90 days', range: lastDays(90) },
  {
    id: 'month',
    label: 'This month',
    range: () => {
      const to = storeToday();
      return { from: `${to.slice(0, 7)}-01`, to };
    },
  },
  {
    id: 'lastMonth',
    label: 'Last month',
    range: () => {
      const to = addDays(`${storeToday().slice(0, 7)}-01`, -1);
      return { from: `${to.slice(0, 7)}-01`, to };
    },
  },
  {
    id: 'year',
    label: 'This year',
    range: () => {
      const to = storeToday();
      return { from: `${to.slice(0, 4)}-01-01`, to };
    },
  },
];
