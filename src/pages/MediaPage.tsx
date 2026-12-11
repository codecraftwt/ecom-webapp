import { Copy, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent } from 'react';
import { Badge, DataTable, IconButton, PageHeader } from '../components/ui';
import { confirmDelete, useAction, useList } from '../hooks/useData';
import { useListParams } from '../hooks/useListParams';
import { apiSend, resolveMediaUrl, uploadImage } from '../lib/api';
import { formatDateTime, plural } from '../lib/format';
import { toast } from '../stores/feedbackStore';
import type { MediaFile } from '../types/platform';

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function MediaPage() {
  const params = useListParams();
  const { data, error, isFetching, refetch } = useList<MediaFile>('media', '/media', params.query);
  const upload = useAction({
    run: async (files: File[]) => {
      for (const file of files) await uploadImage(file);
      return files.length;
    },
    success: (count) => `${plural(count, 'image')} uploaded`,
    refresh: ['media'],
  });
  const remove = useAction({
    run: (id: string) => apiSend('DELETE', `/media/${id}`),
    success: 'Image deleted',
    refresh: ['media'],
  });

  function handleFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (files.length) upload.mutate(files);
  }

  async function copyLink(file: MediaFile) {
    try {
      await navigator.clipboard.writeText(resolveMediaUrl(file.url) ?? file.url);
      toast.success('Link copied');
    } catch {
      toast.error("The browser didn't allow copying.");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Media library" description="Every uploaded picture and where it is used.">
        <label
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-3.5 py-2 text-sm font-semibold text-[var(--color-primary-foreground)] ${
            upload.isPending ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          <Upload className="h-4 w-4" />
          {upload.isPending ? 'Uploading...' : 'Upload images'}
          <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
        </label>
      </PageHeader>
      <DataTable
        rows={data?.items}
        rowId={(f) => f.id}
        loading={isFetching}
        error={error}
        onRetry={() => void refetch()}
        empty="No images have been uploaded yet."
        params={params}
        pagination={data?.pagination}
        columns={[
          {
            key: 'image',
            label: 'Image',
            render: (f) => (
              <a
                href={resolveMediaUrl(f.url)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 hover:text-[var(--color-primary)]"
              >
                <img
                  src={resolveMediaUrl(f.url)}
                  alt=""
                  loading="lazy"
                  className="h-14 w-14 rounded-[var(--radius-sm)] border border-[var(--color-border)] object-cover"
                />
                <span className="break-all">{f.filename}</span>
              </a>
            ),
          },
          {
            key: 'used',
            label: 'Used by',
            render: (f) => (f.usedBy.length ? f.usedBy.join(', ') : <Badge>Not used</Badge>),
          },
          { key: 'size', label: 'Size', right: true, render: (f) => formatSize(f.size) },
          { key: 'date', label: 'Uploaded', render: (f) => formatDateTime(f.uploadedAt) },
          {
            key: 'actions',
            label: '',
            right: true,
            render: (f) => (
              <div className="flex justify-end">
                <IconButton icon={Copy} label="Copy link" onClick={() => void copyLink(f)} />
                <IconButton
                  icon={Trash2}
                  label={f.usedBy.length ? 'In use, so it can’t be deleted' : 'Delete'}
                  danger
                  disabled={f.usedBy.length > 0}
                  onClick={async () => {
                    if (await confirmDelete(f.filename)) remove.mutate(f.id);
                  }}
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
