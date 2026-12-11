import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { MessageModal } from '../components/MessageModal';
import { Button, DataTable, IconButton, PageHeader } from '../components/ui';
import { useAction, useList } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { confirmAction } from '../stores/feedbackStore';
import type { Broadcast } from '../types/platform';

export function MessagesPage() {
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<Broadcast>(
    'messages',
    '/notifications/broadcasts',
    params.query,
  );
  const [composing, setComposing] = useState(false);
  const withdraw = useAction({
    run: (id: string) => apiSend('DELETE', `/notifications/broadcasts/${id}`),
    success: 'Message withdrawn',
    refresh: ['messages'],
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer messages"
        description="News and offers shown under Notifications in the app."
      >
        <Button variant="primary" icon={Plus} onClick={() => setComposing(true)}>
          New message
        </Button>
      </PageHeader>
      <DataTable
        rows={data?.items}
        rowId={(m) => m._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No messages sent yet."
        params={params}
        pagination={data?.pagination}
        columns={[
          {
            key: 'message',
            label: 'Message',
            render: (m) => (
              <div className="max-w-lg">
                <div className="font-medium">{m.title}</div>
                <div className="text-xs text-[var(--color-text-muted)]">{m.body}</div>
              </div>
            ),
          },
          { key: 'to', label: 'Sent to', render: (m) => m.segment ?? '—' },
          {
            key: 'read',
            label: 'Read by',
            right: true,
            render: (m) =>
              m.recipientCount === null ? m.readCount : `${m.readCount} of ${m.recipientCount}`,
          },
          { key: 'by', label: 'Sent by', render: (m) => m.sentBy?.name ?? '—' },
          { key: 'date', label: 'Date', render: (m) => formatDateTime(m.createdAt) },
          {
            key: 'actions',
            label: '',
            right: true,
            render: (m) => (
              <IconButton
                icon={Trash2}
                label="Withdraw"
                danger
                onClick={async () => {
                  const ok = await confirmAction({
                    title: 'Withdraw this message?',
                    message: 'It disappears from the app for everyone, read or not.',
                    confirmLabel: 'Withdraw',
                    danger: true,
                  });
                  if (ok) withdraw.mutate(m._id);
                }}
              />
            ),
          },
        ]}
      />
      {composing ? <MessageModal onClose={() => setComposing(false)} /> : null}
    </div>
  );
}
