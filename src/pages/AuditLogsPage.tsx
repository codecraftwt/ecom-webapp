import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface AuditLogItem {
  _id: string;
  action: string;
  resource: string;
  summary: string;
  ip?: string;
  actor?: { name: string; email: string };
  createdAt: string;
}

export function AuditLogsPage() {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => {
      const res = await apiFetch<{ success: boolean; data: { items: AuditLogItem[] } }>(
        '/audit-logs',
      );
      return res.data.items;
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Audit Logs</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          Immutable trail of administrative actions across orders, settings, and themes.
        </p>
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--color-border)] bg-[var(--color-background)] text-xs uppercase text-[var(--color-text-muted)]">
            <tr>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Summary</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                  Loading audit logs...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                  No audit entries yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log._id} className="hover:bg-[var(--color-background)]/50">
                  <td className="px-4 py-3 font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <History className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                      <span>{log.action}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">{log.summary}</td>
                  <td className="px-4 py-3 text-xs text-[var(--color-text-muted)]">
                    {log.actor?.name || 'System'} ({log.actor?.email || '—'})
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--color-text-muted)]">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
