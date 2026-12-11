import type { Address } from '../types/platform';
import { Field, Input } from './ui';

const FIELDS: Array<{
  key: keyof Address;
  label: string;
  optional?: boolean;
  wide?: boolean;
  min?: number;
}> = [
  { key: 'name', label: 'Full name' },
  { key: 'phone', label: 'Phone', optional: true },
  { key: 'line1', label: 'Address', wide: true, min: 2 },
  { key: 'line2', label: 'Apartment, landmark (optional)', optional: true, wide: true },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'postalCode', label: 'PIN / postal code', min: 2 },
  { key: 'country', label: 'Country', min: 2 },
];

export function AddressFields<T extends Address>({
  value,
  onChange,
}: {
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {FIELDS.map((f) => (
        <Field key={f.key} label={f.label} className={f.wide ? 'sm:col-span-2' : ''}>
          <Input
            required={!f.optional}
            minLength={f.min}
            value={value[f.key] ?? ''}
            onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}
          />
        </Field>
      ))}
    </div>
  );
}
