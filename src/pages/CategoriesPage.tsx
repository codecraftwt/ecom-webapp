import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageField } from '../components/ImageField';
import { Thumb } from '../components/StatusBadges';
import {
  Badge,
  BulkBar,
  Button,
  Checkbox,
  DataTable,
  Field,
  FilterBar,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '../components/ui';
import { confirmDelete, reportBulk, useAction, useResource, useSelection } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend } from '../lib/api';
import { plural } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import type { BulkResult, Category } from '../types/platform';

const KEYS = ['categories', 'products'];

interface TreeRow {
  category: Category;
  depth: number;
  siblings: Category[];
}

/** Parents followed by what is inside them, in display order. */
function buildTree(categories: Category[]): TreeRow[] {
  const ids = new Set(categories.map((c) => c._id));
  const childrenOf = (parent: string | null) =>
    categories.filter((c) => {
      const id = c.parentId?._id;
      return parent ? id === parent : !id || !ids.has(id);
    });
  const walk = (parent: string | null, depth: number): TreeRow[] => {
    const siblings = childrenOf(parent);
    return siblings.flatMap((category) => [
      { category, depth, siblings },
      ...walk(category._id, depth + 1),
    ]);
  };
  return walk(null, 0);
}

export function CategoriesPage() {
  const { hasPermission } = useAuthStore();
  const canWrite = hasPermission('categories:write');
  const params = useListParams();
  const { data, error, isFetching, refetch } = useResource<Category[]>(
    ['categories'],
    '/categories',
  );
  const selection = useSelection(params.query);
  const [editing, setEditing] = useState<{ category?: Category; parentId?: string } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const reorder = useAction({
    run: (ids: string[]) => apiSend('POST', '/categories/reorder', { ids }),
    refresh: ['categories'],
  });
  const bulk = useAction({
    run: (action: 'activate' | 'deactivate' | 'delete') =>
      apiSend<BulkResult>('POST', '/categories/bulk', { ids: selection.ids, action }),
    success: (result) => reportBulk(result, 'category', 'categories'),
    refresh: KEYS,
    onDone: selection.clear,
  });

  const q = params.get('q').toLowerCase();
  const isActive = params.get('isActive');
  const filtered = Boolean(q || isActive);
  const rows = data
    ? buildTree(data).filter(
        ({ category: c }) =>
          c.name.toLowerCase().includes(q) && (!isActive || String(c.isActive) === isActive),
      )
    : undefined;

  function move({ category, siblings }: TreeRow, by: -1 | 1) {
    const ids = siblings.map((s) => s._id);
    const i = ids.indexOf(category._id);
    [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
    reorder.mutate(ids);
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Categories" description="How products are grouped in the app, in this order.">
        {canWrite ? (
          <Button variant="primary" icon={Plus} onClick={() => setEditing({})}>
            New category
          </Button>
        ) : null}
      </PageHeader>
      <FilterBar
        params={params}
        search="Category name"
        filters={[
          {
            type: 'select',
            key: 'isActive',
            label: 'Shown and hidden',
            options: [
              { value: 'true', label: 'Shown' },
              { value: 'false', label: 'Hidden' },
            ],
          },
        ]}
      />
      {canWrite ? (
        <BulkBar count={selection.ids.length} onClear={selection.clear}>
          <Button small onClick={() => bulk.mutate('activate')}>
            Show
          </Button>
          <Button small onClick={() => bulk.mutate('deactivate')}>
            Hide
          </Button>
          <Button
            small
            variant="danger"
            onClick={async () => {
              const ok = await confirmDelete(
                plural(selection.ids.length, 'category', 'categories'),
                "Categories that still contain products or other categories are skipped. This can't be undone.",
              );
              if (ok) bulk.mutate('delete');
            }}
          >
            Delete
          </Button>
        </BulkBar>
      ) : null}
      <DataTable
        rows={rows}
        rowId={(r) => r.category._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty={filtered ? 'No categories match these filters.' : 'No categories yet.'}
        selection={canWrite ? selection : undefined}
        columns={[
          {
            key: 'name',
            label: 'Category',
            render: ({ category: c, depth }) => (
              <div
                className="flex items-center gap-3"
                style={{ paddingLeft: filtered ? 0 : depth * 28 }}
              >
                <Thumb url={c.imageUrl} />
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-[var(--color-text-muted)]">
                    {filtered && c.parentId ? `In ${c.parentId.name}` : c.description}
                  </div>
                </div>
              </div>
            ),
          },
          {
            key: 'products',
            label: 'Products',
            right: true,
            render: ({ category: c }) =>
              hasPermission('products:read') && c.productCount ? (
                <Link
                  to={`/products?categoryId=${c._id}`}
                  className="text-[var(--color-primary)] hover:underline"
                >
                  {c.productCount}
                </Link>
              ) : (
                (c.productCount ?? 0)
              ),
          },
          {
            key: 'status',
            label: 'Status',
            render: ({ category: c }) =>
              c.isActive ? <Badge tone="success">Shown</Badge> : <Badge>Hidden</Badge>,
          },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (row) => {
              const { category: c, siblings } = row;
              const i = siblings.indexOf(c);
              return (
                <div className="flex justify-end">
                  {filtered ? null : (
                    <>
                      <IconButton
                        icon={ArrowUp}
                        label="Move up"
                        disabled={i === 0 || reorder.isPending}
                        onClick={() => move(row, -1)}
                      />
                      <IconButton
                        icon={ArrowDown}
                        label="Move down"
                        disabled={i === siblings.length - 1 || reorder.isPending}
                        onClick={() => move(row, 1)}
                      />
                    </>
                  )}
                  <IconButton
                    icon={Plus}
                    label={`Add a category inside ${c.name}`}
                    onClick={() => setEditing({ parentId: c._id })}
                  />
                  <IconButton
                    icon={Pencil}
                    label={`Edit ${c.name}`}
                    onClick={() => setEditing({ category: c })}
                  />
                  <IconButton
                    icon={Trash2}
                    label={`Delete ${c.name}`}
                    danger
                    onClick={() => setDeleting(c)}
                  />
                </div>
              );
            },
          },
        ]}
      />
      {editing && data ? (
        <CategoryModal {...editing} categories={data} onClose={() => setEditing(null)} />
      ) : null}
      {deleting && data ? (
        <DeleteModal category={deleting} categories={data} onClose={() => setDeleting(null)} />
      ) : null}
    </div>
  );
}

function CategoryModal({
  category,
  parentId: initialParent,
  categories,
  onClose,
}: {
  category?: Category;
  parentId?: string;
  categories: Category[];
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [parentId, setParentId] = useState(category?.parentId?._id ?? initialParent ?? '');
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? '');
  const [isActive, setIsActive] = useState(category?.isActive ?? true);

  const save = useAction({
    run: () =>
      apiSend(
        category ? 'PATCH' : 'POST',
        category ? `/categories/${category._id}` : '/categories',
        {
          name: name.trim(),
          description,
          parentId: parentId || null,
          imageUrl,
          isActive,
          // A new category goes to the end.
          ...(category
            ? {}
            : { sortOrder: Math.max(-1, ...categories.map((c) => c.sortOrder)) + 1 }),
        },
      ),
    success: 'Category saved',
    refresh: KEYS,
    onDone: onClose,
  });

  // A category can't go inside itself or anything below it.
  const tree = buildTree(categories);
  const blocked = new Set(category ? [category._id] : []);
  for (const { category: c } of tree) {
    if (c.parentId && blocked.has(c.parentId._id)) blocked.add(c._id);
  }

  return (
    <Modal
      title={category ? `Edit ${category.name}` : 'New category'}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submitting={save.isPending}
    >
      <Field label="Name">
        <Input
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Field>
      <Field label="Inside">
        <Select
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          options={[
            { value: '', label: 'Top level' },
            ...tree
              .filter((r) => !blocked.has(r.category._id))
              .map((r) => ({
                value: r.category._id,
                label: `${'— '.repeat(r.depth)}${r.category.name}`,
              })),
          ]}
        />
      </Field>
      <Field label="Description (optional)">
        <Textarea
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <div>
        <span className="mb-1 block text-sm font-medium">Picture (optional)</span>
        <ImageField
          images={imageUrl ? [imageUrl] : []}
          onChange={([url]) => setImageUrl(url ?? '')}
        />
      </div>
      <Checkbox label="Show in the app" checked={isActive} onChange={setIsActive} />
    </Modal>
  );
}

function DeleteModal({
  category,
  categories,
  onClose,
}: {
  category: Category;
  categories: Category[];
  onClose: () => void;
}) {
  const [target, setTarget] = useState('');
  const hasChildren = categories.some((c) => c.parentId?._id === category._id);
  const count = category.productCount ?? 0;
  const remove = useAction({
    run: () =>
      apiSend('DELETE', `/categories/${category._id}${target ? `?reassignTo=${target}` : ''}`),
    success: 'Category deleted',
    refresh: KEYS,
    onDone: onClose,
  });

  if (hasChildren) {
    return (
      <Modal title={`${category.name} isn't empty`} onClose={onClose}>
        <p className="text-sm text-[var(--color-text-muted)]">
          It still has categories inside it. Move or delete those first.
        </p>
      </Modal>
    );
  }
  return (
    <Modal
      title={`Delete ${category.name}?`}
      onClose={onClose}
      onSubmit={() => remove.mutate()}
      submitLabel="Delete"
      submitting={remove.isPending}
      danger
    >
      {count > 0 ? (
        <Field label={`Move its ${plural(count, 'product')} to`}>
          <Select
            required
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            options={[
              { value: '', label: 'Choose a category' },
              ...categories
                .filter((c) => c._id !== category._id)
                .map((c) => ({ value: c._id, label: c.name })),
            ]}
          />
        </Field>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)]">This can't be undone.</p>
      )}
    </Modal>
  );
}
