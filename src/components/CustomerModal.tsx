import { useState } from 'react';
import { useAction } from '../hooks/useData';
import { apiSend } from '../lib/api';
import { splitTags } from '../lib/format';
import type { Customer } from '../types/platform';
import { Field, Input, Modal, Textarea } from './ui';

/** Creates a customer, or edits the given one. Addresses are managed on the customer's page. */
export function CustomerModal({
  customer,
  onClose,
  onSaved,
}: {
  customer?: Customer;
  onClose: () => void;
  onSaved?: (customer: Customer) => void;
}) {
  const [name, setName] = useState(customer?.name ?? '');
  const [email, setEmail] = useState(customer?.email ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [tags, setTags] = useState(customer?.tags.join(', ') ?? '');
  const [notes, setNotes] = useState(customer?.notes ?? '');

  const save = useAction({
    run: () =>
      apiSend<Customer>(
        customer ? 'PATCH' : 'POST',
        customer ? `/customers/${customer._id}` : '/customers',
        { name: name.trim(), email: email.trim(), phone: phone.trim(), tags: splitTags(tags), notes },
      ),
    success: customer ? 'Customer saved' : 'Customer added',
    refresh: ['customers'],
    onDone: (saved) => {
      onSaved?.(saved);
      onClose();
    },
  });

  return (
    <Modal
      title={customer ? 'Edit customer' : 'New customer'}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitting={save.isPending}
    >
      <Field label="Name">
        <Input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Email">
        <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Phone (optional)">
        <Input type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Field label="Tags (optional)" hint="Separate with commas, for example: vip, wholesale">
        <Input value={tags} onChange={(e) => setTags(e.target.value)} />
      </Field>
      <Field label="Staff notes (optional)">
        <Textarea maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </Modal>
  );
}
