import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ImageField } from '../components/ImageField';
import { SearchPicker } from '../components/SearchPicker';
import { Thumb } from '../components/StatusBadges';
import {
  Badge,
  Button,
  Checkbox,
  DataTable,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Select,
} from '../components/ui';
import { confirmDelete, useAction, useResource } from '../hooks/useData';
import { apiSend } from '../lib/api';
import { formatDateTime, fromLocalInput, humanize, toLocalInput } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import { toast } from '../stores/feedbackStore';
import type { Banner, Category, Product } from '../types/platform';

const LINK_LABEL: Record<Banner['linkType'], string> = {
  none: 'Opens nothing',
  product: 'Opens a product',
  category: 'Opens a category',
  offers: 'Opens all offers',
  search: 'Opens a search',
};

function bannerState(b: Banner) {
  const now = Date.now();
  if (!b.isActive) return <Badge>Off</Badge>;
  if (b.endsAt && new Date(b.endsAt).getTime() < now) return <Badge>Ended</Badge>;
  if (b.startsAt && new Date(b.startsAt).getTime() > now) {
    return <Badge tone="primary">Scheduled</Badge>;
  }
  return <Badge tone="success">Showing</Badge>;
}

export function BannersPage() {
  const canWrite = useAuthStore((s) => s.hasPermission('banners:write'));
  const { data, error, isFetching, refetch } = useResource<Banner[]>(['banners'], '/banners');
  const [editing, setEditing] = useState<Banner | 'new' | null>(null);

  const toggle = useAction({
    run: (b: Banner) => apiSend('PATCH', `/banners/${b._id}`, { isActive: !b.isActive }),
    refresh: ['banners'],
  });
  const remove = useAction({
    run: (id: string) => apiSend('DELETE', `/banners/${id}`),
    success: 'Banner deleted',
    refresh: ['banners'],
  });
  const reorder = useAction({
    run: (ids: string[]) => apiSend('POST', '/banners/reorder', { ids }),
    refresh: ['banners'],
  });

  function move(index: number, by: -1 | 1) {
    const ids = data!.map((b) => b._id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    reorder.mutate(ids);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="App banners"
        description="Shown at the top of the app's home screen, in this order. Without any, the app picks offers itself."
      >
        {canWrite ? (
          <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>
            New banner
          </Button>
        ) : null}
      </PageHeader>
      <DataTable
        rows={data}
        rowId={(b) => b._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No banners yet."
        columns={[
          {
            key: 'banner',
            label: 'Banner',
            render: (b) => (
              <div className="flex items-center gap-3">
                <Thumb url={b.imageUrl} />
                <div>
                  <div className="font-medium">{b.title}</div>
                  <div className="text-xs text-[var(--color-text-muted)]">{b.subtitle}</div>
                </div>
              </div>
            ),
          },
          {
            key: 'link',
            label: 'When tapped',
            render: (b) =>
              b.linkType === 'search' ? `Searches for “${b.linkValue}”` : LINK_LABEL[b.linkType],
          },
          {
            key: 'dates',
            label: 'Dates',
            render: (b) => (
              <div className="text-xs">
                {b.startsAt ? <div>From {formatDateTime(b.startsAt)}</div> : null}
                {b.endsAt ? <div>Until {formatDateTime(b.endsAt)}</div> : null}
                {!b.startsAt && !b.endsAt ? 'Always' : null}
              </div>
            ),
          },
          { key: 'state', label: 'State', render: bannerState },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (b) => {
              const index = data!.indexOf(b);
              return (
                <div className="flex items-center justify-end">
                  <IconButton
                    icon={ArrowUp}
                    label="Move up"
                    disabled={index === 0 || reorder.isPending}
                    onClick={() => move(index, -1)}
                  />
                  <IconButton
                    icon={ArrowDown}
                    label="Move down"
                    disabled={index === data!.length - 1 || reorder.isPending}
                    onClick={() => move(index, 1)}
                  />
                  <Button small onClick={() => toggle.mutate(b)}>
                    Turn {b.isActive ? 'off' : 'on'}
                  </Button>
                  <IconButton icon={Pencil} label="Edit" onClick={() => setEditing(b)} />
                  <IconButton
                    icon={Trash2}
                    label="Delete"
                    danger
                    onClick={async () => {
                      if (await confirmDelete(`the banner "${b.title}"`)) remove.mutate(b._id);
                    }}
                  />
                </div>
              );
            },
          },
        ]}
      />
      {editing ? (
        <BannerModal
          banner={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

function BannerModal({ banner, onClose }: { banner?: Banner; onClose: () => void }) {
  const { hasPermission } = useAuthStore();
  const [form, setForm] = useState({
    title: banner?.title ?? '',
    subtitle: banner?.subtitle ?? '',
    ctaLabel: banner?.ctaLabel ?? 'Shop now',
    color: banner?.color ?? 'violet',
    linkType: banner?.linkType ?? 'none',
    linkValue: banner?.linkValue ?? '',
    startsAt: toLocalInput(banner?.startsAt),
    endsAt: toLocalInput(banner?.endsAt),
  });
  const [imageUrl, setImageUrl] = useState(banner?.imageUrl ?? '');
  const [isActive, setIsActive] = useState(banner?.isActive ?? true);
  const [pickedProduct, setPickedProduct] = useState<Product | null>(null);
  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
  });

  const { data: categories = [] } = useResource<Category[]>(
    ['categories'],
    '/categories',
    form.linkType === 'category' && hasPermission('categories:read'),
  );
  const savedProductId = form.linkType === 'product' && !pickedProduct ? form.linkValue : '';
  const { data: savedProduct } = useResource<Product>(
    ['products', savedProductId],
    `/products/${savedProductId}`,
    Boolean(savedProductId) && hasPermission('products:read'),
  );
  const linkedProduct = pickedProduct ?? (savedProductId ? savedProduct : undefined);

  const save = useAction({
    run: () =>
      apiSend(banner ? 'PATCH' : 'POST', banner ? `/banners/${banner._id}` : '/banners', {
        ...form,
        imageUrl,
        isActive,
        startsAt: fromLocalInput(form.startsAt),
        endsAt: fromLocalInput(form.endsAt),
      }),
    success: 'Banner saved',
    refresh: ['banners'],
    onDone: onClose,
  });

  return (
    <Modal
      title={banner ? 'Edit banner' : 'New banner'}
      wide
      onClose={onClose}
      onSubmit={() => {
        if (form.linkType === 'product' && !form.linkValue) toast.error('Choose a product');
        else save.mutate();
      }}
      submitting={save.isPending}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title">
          <Input required minLength={2} maxLength={80} {...bind('title')} />
        </Field>
        <Field label="Second line (optional)">
          <Input maxLength={120} {...bind('subtitle')} />
        </Field>
        <Field label="Button text">
          <Input required maxLength={24} {...bind('ctaLabel')} />
        </Field>
        <Field label="Colour">
          <Select
            {...bind('color')}
            options={['violet', 'teal', 'orange', 'blue'].map((c) => ({
              value: c,
              label: humanize(c),
            }))}
          />
        </Field>
        <Field label="When tapped">
          <Select
            value={form.linkType}
            onChange={(e) => {
              setPickedProduct(null);
              setForm({
                ...form,
                linkType: e.target.value as Banner['linkType'],
                linkValue: '',
              });
            }}
            options={Object.entries(LINK_LABEL).map(([value, label]) => ({ value, label }))}
          />
        </Field>
        {form.linkType === 'search' ? (
          <Field label="Search for">
            <Input required maxLength={120} {...bind('linkValue')} />
          </Field>
        ) : null}
        {form.linkType === 'category' ? (
          <Field label="Category">
            <Select
              required
              {...bind('linkValue')}
              options={[
                { value: '', label: 'Choose a category' },
                ...categories.map((c) => ({ value: c._id, label: c.name })),
              ]}
            />
          </Field>
        ) : null}
        {form.linkType === 'product' ? (
          <div>
            <span className="mb-1 block text-sm font-medium">
              Product{linkedProduct ? `: ${linkedProduct.title}` : ''}
            </span>
            <SearchPicker<Product>
              path="/products?status=active"
              placeholder={linkedProduct ? 'Choose another product' : 'Find a product'}
              label={(p) => p.title}
              onPick={(p) => {
                setPickedProduct(p);
                setForm({ ...form, linkValue: p._id });
              }}
            />
          </div>
        ) : null}
      </div>
      <div>
        <span className="mb-1 block text-sm font-medium">Picture (optional)</span>
        <ImageField
          images={imageUrl ? [imageUrl] : []}
          onChange={([url]) => setImageUrl(url ?? '')}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Show from (optional)">
          <Input type="datetime-local" {...bind('startsAt')} />
        </Field>
        <Field label="Show until (optional)">
          <Input type="datetime-local" min={form.startsAt || undefined} {...bind('endsAt')} />
        </Field>
      </div>
      <Checkbox label="Show in the app" checked={isActive} onChange={setIsActive} />
    </Modal>
  );
}
