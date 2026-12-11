import { useState } from 'react';
import {
  Button,
  DataTable,
  ExportButton,
  FilterBar,
  Modal,
  PageHeader,
} from '../components/ui';
import { useList, useResource } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { formatDateTime, humanize } from '../lib/format';
import type { AuditLog } from '../types/platform';

export function AuditLogsPage() {
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<AuditLog>(
    'audit',
    '/audit-logs',
    params.query,
  );
  const { data: facets } = useResource<{
    resources: string[];
    actors: Array<{ _id: string; name: string }>;
  }>(['audit', 'facets'], '/audit-logs/facets');
  const [viewing, setViewing] = useState<AuditLog | null>(null);

  return (
    <div className="space-y-5">
      <PageHeader title="Audit logs" description="Who changed what, and when.">
        <ExportButton path="/audit-logs/export" query={params.filterQuery} filename="audit-logs" />
      </PageHeader>
      <FilterBar
        params={params}
        search="Search the description"
        filters={[
          { type: 'dates' },
          {
            type: 'select',
            key: 'resource',
            label: 'Every section',
            options: (facets?.resources ?? []).map((r) => ({ value: r, label: humanize(r) })),
          },
          {
            type: 'select',
            key: 'actorId',
            label: 'Everyone',
            options: (facets?.actors ?? []).map((a) => ({ value: a._id, label: a.name })),
          },
        ]}
      />
      <DataTable
        rows={data?.items}
        rowId={(l) => l._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="Nothing matches these filters."
        params={params}
        pagination={data?.pagination}
        columns={[
          {
            key: 'date',
            label: 'Date',
            render: (l) => <span className="whitespace-nowrap">{formatDateTime(l.createdAt)}</span>,
          },
          {
            key: 'actor',
            label: 'Person',
            render: (l) => (
              <>
                {l.actor?.name ?? 'System'}
                <div className="text-xs text-[var(--color-text-muted)]">{l.actor?.email}</div>
              </>
            ),
          },
          { key: 'resource', label: 'Section', render: (l) => humanize(l.resource) },
          { key: 'summary', label: 'What happened', render: (l) => l.summary },
          {
            key: 'details',
            label: '',
            right: true,
            render: (l) => (
              <Button small onClick={() => setViewing(l)}>
                Details
              </Button>
            ),
          },
        ]}
      />
      {viewing ? (
        <Modal title={viewing.summary} onClose={() => setViewing(null)} wide>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-[var(--color-text-muted)]">Date</dt>
            <dd>{formatDateTime(viewing.createdAt)}</dd>
            <dt className="text-[var(--color-text-muted)]">Person</dt>
            <dd>{viewing.actor?.name ?? 'System'}</dd>
            <dt className="text-[var(--color-text-muted)]">Action</dt>
            <dd>{viewing.action}</dd>
            <dt className="text-[var(--color-text-muted)]">Record ID</dt>
            <dd>{viewing.resourceId ?? '—'}</dd>
            <dt className="text-[var(--color-text-muted)]">IP address</dt>
            <dd>{viewing.ip ?? '—'}</dd>
          </dl>
          {viewing.metadata && Object.keys(viewing.metadata).length > 0 ? (
            <pre className="max-h-72 overflow-auto rounded-[var(--radius-sm)] bg-[var(--color-background)] p-3 text-xs">
              {JSON.stringify(viewing.metadata, null, 2)}
            </pre>
          ) : null}
        </Modal>
      ) : null}
    </div>
  );
}
