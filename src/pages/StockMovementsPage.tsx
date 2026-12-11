import { ArrowLeft } from 'lucide-react';
import { stockLogColumns } from '../components/stockLogColumns';
import { DataTable, ExportButton, FilterBar, LinkButton, PageHeader } from '../components/ui';
import { useList } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import type { InventoryLog } from '../types/platform';

export function StockMovementsPage() {
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<InventoryLog>(
    'inventory',
    '/inventory/logs',
    params.query,
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Stock movements" description="Every change in stock, who made it and why.">
        <LinkButton to="/inventory" icon={ArrowLeft}>
          Inventory
        </LinkButton>
        <ExportButton
          path="/inventory/logs/export"
          query={params.filterQuery}
          filename="stock-movements"
        />
      </PageHeader>
      <FilterBar
        params={params}
        search="SKU or note"
        filters={[
          { type: 'dates' },
          {
            type: 'select',
            key: 'reason',
            label: 'Any reason',
            options: [
              { value: 'sale', label: 'Sale' },
              { value: 'restock', label: 'Restock' },
              { value: 'returned', label: 'Returned' },
              { value: 'damaged', label: 'Damaged' },
              { value: 'adjustment', label: 'Adjustment' },
            ],
          },
          {
            type: 'select',
            key: 'direction',
            label: 'In and out',
            options: [
              { value: 'in', label: 'Stock in' },
              { value: 'out', label: 'Stock out' },
            ],
          },
        ]}
      />
      <DataTable
        rows={data?.items}
        rowId={(l) => l._id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No stock movements match these filters."
        params={params}
        pagination={data?.pagination}
        columns={stockLogColumns}
      />
    </div>
  );
}
