import { Boxes, CircleAlert, CircleX, History, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ProductBadge, Thumb } from '../components/StatusBadges';
import { StockModal, type StockTarget } from '../components/StockModal';
import {
  Badge,
  BulkBar,
  Button,
  DataTable,
  ExportButton,
  FilterBar,
  LinkButton,
  PageHeader,
  StatCard,
} from '../components/ui';
import { useList, useResource, useSelection } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { formatMoney, formatNumber, plural } from '../lib/format';
import { useAuthStore } from '../stores/authStore';
import type { Category, StockRow } from '../types/platform';

interface StockSummary {
  skus: number;
  units: number;
  costValue: number;
  retailValue: number;
  missingCost: number;
  low: number;
  out: number;
}

export function InventoryPage() {
  const { hasPermission } = useAuthStore();
  const canWrite = hasPermission('products:write');
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<StockRow, { summary: StockSummary }>(
    'inventory',
    '/inventory',
    params.query,
  );
  const { data: categories = [] } = useResource<Category[]>(
    ['categories'],
    '/categories',
    hasPermission('categories:read'),
  );
  const selection = useSelection(params.query);
  const [editing, setEditing] = useState<StockTarget[] | null>(null);

  return (
    <div className="space-y-5">
      <PageHeader title="Inventory" description="Stock of every variant.">
        <LinkButton to="/inventory/movements" icon={History}>
          Stock movements
        </LinkButton>
        <ExportButton path="/inventory/export" query={params.filterQuery} filename="inventory" />
      </PageHeader>

      {data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Units in stock"
            icon={Boxes}
            value={formatNumber(data.summary.units)}
            sub={plural(data.summary.skus, 'variant')}
          />
          <StatCard
            label="Stock value at cost"
            icon={Wallet}
            tone="success"
            value={formatMoney(data.summary.costValue)}
            sub={
              data.summary.missingCost
                ? `${plural(data.summary.missingCost, 'variant')} without a cost price`
                : `${formatMoney(data.summary.retailValue)} at selling price`
            }
          />
          <StatCard
            label="Running low"
            icon={CircleAlert}
            tone="warning"
            value={formatNumber(data.summary.low)}
          />
          <StatCard
            label="Out of stock"
            icon={CircleX}
            tone="error"
            value={formatNumber(data.summary.out)}
          />
        </div>
      ) : null}

      <FilterBar
        params={params}
        search="Product, SKU or barcode"
        filters={[
          {
            type: 'select',
            key: 'stock',
            label: 'Any stock level',
            options: [
              { value: 'out', label: 'Out of stock' },
              { value: 'low', label: 'Running low' },
              { value: 'ok', label: 'Enough stock' },
            ],
          },
          {
            type: 'select',
            key: 'status',
            label: 'Any product status',
            options: [
              { value: 'active', label: 'Active' },
              { value: 'draft', label: 'Draft' },
              { value: 'archived', label: 'Archived' },
            ],
          },
          {
            type: 'select',
            key: 'categoryId',
            label: 'Any category',
            options: categories.map((c) => ({ value: c._id, label: c.name })),
          },
        ]}
      />

      {canWrite ? (
        <BulkBar count={selection.ids.length} onClear={selection.clear}>
          <Button
            small
            onClick={() =>
              setEditing(data?.items.filter((r) => selection.ids.includes(r._id)) ?? [])
            }
          >
            Change stock or alert level
          </Button>
        </BulkBar>
      ) : null}

      <DataTable
        rows={data?.items}
        rowId={(r) => r._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No variants match these filters."
        params={params}
        pagination={data?.pagination}
        selection={canWrite ? selection : undefined}
        columns={[
          {
            key: 'product',
            label: 'Product',
            sort: 'title',
            render: (r) => (
              <div className="flex items-center gap-3">
                <Thumb url={r.imageUrl} />
                <div>
                  <Link
                    to={`/products/${r.productId}`}
                    className="font-medium hover:text-[var(--color-primary)]"
                  >
                    {r.title}
                  </Link>
                  <div className="text-xs text-[var(--color-text-muted)]">{r.variantTitle}</div>
                </div>
              </div>
            ),
          },
          { key: 'sku', label: 'SKU', sort: 'sku', render: (r) => r.sku },
          { key: 'status', label: 'Status', render: (r) => <ProductBadge status={r.status} /> },
          { key: 'price', label: 'Price', sort: 'price', right: true, render: (r) => formatMoney(r.price) },
          {
            key: 'cost',
            label: 'Cost',
            right: true,
            render: (r) => (r.costPrice === undefined ? '—' : formatMoney(r.costPrice)),
          },
          { key: 'alert', label: 'Alert at', right: true, render: (r) => r.lowStockThreshold },
          {
            key: 'stock',
            label: 'In stock',
            sort: 'stock',
            right: true,
            render: (r) => (
              <div className="flex items-center justify-end gap-2">
                {r.stockQty <= 0 ? (
                  <Badge tone="error">Out</Badge>
                ) : r.stockQty <= r.lowStockThreshold ? (
                  <Badge tone="warning">Low</Badge>
                ) : null}
                <span className="font-semibold">{r.stockQty}</span>
              </div>
            ),
          },
          canWrite && {
            key: 'actions',
            label: '',
            right: true,
            render: (r) => (
              <Button small onClick={() => setEditing([r])}>
                Adjust
              </Button>
            ),
          },
        ]}
      />
      {editing?.length ? (
        <StockModal items={editing} onClose={() => setEditing(null)} onDone={selection.clear} />
      ) : null}
    </div>
  );
}
