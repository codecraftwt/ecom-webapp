import { useState } from 'react';
import { useAction, useResource } from '../hooks/useData';
import { apiSend } from '../lib/api';
import { plural } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import { Field, Input, Modal, Select, Textarea } from './ui';

/** Writes to the given customers, or to a group chosen here. */
export function MessageModal({
  customerIds,
  audience,
  onClose,
  onSent,
}: {
  customerIds?: string[];
  /** Who the given customers are, for the dialog's title. */
  audience?: string;
  onClose: () => void;
  onSent?: () => void;
}) {
  const canSeeTags = useAuthStore((s) => s.hasPermission('customers:read'));
  const [group, setGroup] = useState('all');
  const [tag, setTag] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const { data: tags = [] } = useResource<string[]>(
    ['customers', 'tags'],
    '/customers/tags',
    !customerIds && canSeeTags,
  );

  const send = useAction({
    run: () =>
      apiSend<{ recipientCount: number }>('POST', '/notifications/broadcasts', {
        title,
        body,
        segment: customerIds
          ? { type: 'customers', ids: customerIds }
          : group === 'tag'
            ? { type: 'tag', tag }
            : { type: group },
      }),
    success: (result) => `Sent to ${plural(result.recipientCount, 'customer')}`,
    refresh: ['messages'],
    onDone: () => {
      onSent?.();
      onClose();
    },
  });

  return (
    <Modal
      title={audience ? `Message to ${audience}` : 'New message'}
      onClose={onClose}
      onSubmit={() => send.mutate()}
      submitLabel="Send"
      submitting={send.isPending}
    >
      <p className="text-sm text-[var(--color-text-muted)]">
        The message appears under Notifications in the app.
      </p>
      {customerIds ? null : (
        <Field label="Send to">
          <Select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            options={[
              { value: 'all', label: 'All customers' },
              { value: 'noOrders', label: 'Customers who have not ordered yet' },
              { value: 'repeat', label: 'Customers with two or more orders' },
              ...(tags.length ? [{ value: 'tag', label: 'Customers with a tag' }] : []),
            ]}
          />
        </Field>
      )}
      {!customerIds && group === 'tag' ? (
        <Field label="Tag">
          <Select
            required
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            options={[
              { value: '', label: 'Choose a tag' },
              ...tags.map((t) => ({ value: t, label: t })),
            ]}
          />
        </Field>
      ) : null}
      <Field label="Title">
        <Input
          required
          minLength={2}
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field label="Message">
        <Textarea
          required
          minLength={2}
          maxLength={500}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </Field>
    </Modal>
  );
}
