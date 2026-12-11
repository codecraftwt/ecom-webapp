import { ChevronLeft, Images, Upload, X } from 'lucide-react';
import { type ChangeEvent, useState } from 'react';
import { useResource } from '../hooks/useData';
import { errorMessage, resolveMediaUrl, uploadImage } from '../lib/api';
import { toast } from '../stores/feedbackStore';
import type { MediaFile, Paginated } from '../types/platform';
import { Button, Modal } from './ui';

/** Uploads pictures or picks ones that were uploaded before. The first is the main picture. */
export function ImageField({
  images,
  onChange,
  multiple,
}: {
  images: string[];
  onChange: (images: string[]) => void;
  multiple?: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const add = (urls: string[]) =>
    onChange(multiple ? [...new Set([...images, ...urls])] : urls.slice(-1));

  async function handleFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (files.length === 0) return;
    setUploading(true);
    const uploaded: string[] = [];
    try {
      for (const file of files) uploaded.push(await uploadImage(file));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
      if (uploaded.length) add(uploaded);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {images.map((url, i) => (
        <div key={url} className="group relative">
          <img
            src={resolveMediaUrl(url)}
            alt=""
            className="h-20 w-20 rounded-[var(--radius-md)] border border-[var(--color-line)] object-cover shadow-[var(--shadow-xs)]"
          />
          <button
            type="button"
            aria-label="Remove image"
            onClick={() => onChange(images.filter((u) => u !== url))}
            className="absolute -top-1.5 -right-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          {i > 0 ? (
            <button
              type="button"
              aria-label="Move earlier"
              title="Move earlier"
              onClick={() => {
                const next = [...images];
                [next[i - 1], next[i]] = [next[i], next[i - 1]];
                onChange(next);
              }}
              className="absolute bottom-1 left-1 rounded bg-[var(--color-surface)]/90 p-0.5"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      ))}
      <label
        className={`inline-flex cursor-pointer items-center gap-1.5 h-8 rounded-[var(--radius-sm)] border border-dashed border-[var(--color-border)] bg-[var(--color-fill)] px-3 text-sm font-medium text-[var(--color-primary)] hover:bg-[var(--color-fill-strong)] ${
          uploading ? 'pointer-events-none opacity-60' : ''
        }`}
      >
        <Upload className="h-4 w-4" />
        {uploading ? 'Uploading...' : 'Upload'}
        <input
          type="file"
          accept="image/*"
          multiple={multiple}
          onChange={handleFiles}
          className="hidden"
        />
      </label>
      <Button icon={Images} onClick={() => setLibraryOpen(true)}>
        Choose existing
      </Button>
      {libraryOpen ? (
        <MediaPicker
          onClose={() => setLibraryOpen(false)}
          onPick={(url) => {
            add([url]);
            setLibraryOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}

function MediaPicker({ onPick, onClose }: { onPick: (url: string) => void; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const { data, error } = useResource<Paginated<MediaFile>>(
    ['media', 'picker', page],
    `/media?page=${page}&limit=24`,
  );
  return (
    <Modal title="Choose an image" onClose={onClose} wide>
      {!data ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
          {error ? errorMessage(error) : 'Loading...'}
        </p>
      ) : data.items.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
          No images have been uploaded yet.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {data.items.map((file) => (
              <button
                key={file.id}
                type="button"
                title={file.filename}
                onClick={() => onPick(file.url)}
                className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] transition-all hover:border-[var(--color-primary)] hover:shadow-[var(--shadow-card)]"
              >
                <img
                  src={resolveMediaUrl(file.url)}
                  alt={file.filename}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              </button>
            ))}
          </div>
          {data.pagination.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 text-sm">
              <Button small disabled={page === 1} onClick={() => setPage(page - 1)}>
                Newer
              </Button>
              <Button
                small
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Older
              </Button>
            </div>
          ) : null}
        </>
      )}
    </Modal>
  );
}
