'use client';

import { ApiError } from '@churchconnect/api-client';
import { Alert, Button, buttonClass, cn } from '@churchconnect/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Confirm, useAction, useGet } from '@/features/admin/kit';
import { api } from '@/lib/api';

interface Stored {
  id: string;
  name: string;
  size: number;
}

type Purpose =
  'MEMBER_PHOTO' | 'EVENT_IMAGE' | 'ANNOUNCEMENT_ATTACHMENT' | 'WELFARE_DOCUMENT' | 'CHURCH_LOGO';

/** A private image, fetched with the session and shown from memory. */
export function Picture({ id, alt, className }: { id: string; alt: string; className?: string }) {
  const file = useQuery({
    queryKey: ['file', id],
    queryFn: ({ signal }) => api.blob(`/files/${id}`, signal),
    staleTime: Infinity,
  });
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file.data) return;
    const next = URL.createObjectURL(file.data);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file.data]);
  if (!url) return <div className={cn('rounded-tile bg-surface', className)} aria-hidden />;
  // next/image cannot optimise a blob that only this signed-in browser can read.
  return <img src={url} alt={alt} className={cn('rounded-tile object-cover', className)} />;
}

export function UploadButton({
  purpose,
  ownerId,
  label,
  accept = 'image/jpeg,image/png,image/webp',
}: {
  purpose: Purpose;
  ownerId: string;
  label: string;
  accept?: string;
}) {
  const client = useQueryClient();
  const upload = useMutation({
    mutationFn: (file: File) => {
      if (file.size > 5 * 1024 * 1024) {
        throw new ApiError('Files must be 5 MB or smaller.', 413, 'TOO_LARGE');
      }
      const body = new FormData();
      body.set('purpose', purpose);
      body.set('ownerId', ownerId);
      body.set('file', file);
      return api.request('/files', { method: 'POST', body });
    },
    onSuccess: (r) => toast.success(r.message),
    onError: (e) => toast.error(e.message, { id: 'upload' }),
    onSettled: () => client.invalidateQueries({ queryKey: ['api'] }),
  });

  return (
    <label
      className={buttonClass(
        'secondary',
        cn(
          'justify-self-start focus-within:outline-3 focus-within:outline-brand',
          upload.isPending && 'opacity-60',
        ),
      )}
    >
      {upload.isPending ? 'Uploading' : label}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        disabled={upload.isPending}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload.mutate(file);
          e.target.value = '';
        }}
      />
    </label>
  );
}

/** One picture for a record: shows it, replaces it, removes it. */
export function ImageField({
  purpose,
  ownerId,
  alt,
  canEdit,
  className = 'size-28',
}: {
  purpose: Purpose;
  ownerId: string;
  alt: string;
  canEdit: boolean;
  className?: string;
}) {
  const files = useGet<Stored[]>(`/files?purpose=${purpose}&ownerId=${ownerId}`);
  const action = useAction();
  const current = files.data?.data[0];
  return (
    <div className="flex flex-wrap items-center gap-4">
      {current && <Picture id={current.id} alt={alt} className={className} />}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <UploadButton
            purpose={purpose}
            ownerId={ownerId}
            label={current ? 'Replace picture' : 'Add picture'}
          />
          {current && (
            <Confirm
              label="Remove picture"
              question="The picture is deleted."
              onConfirm={() => action.mutate({ method: 'DELETE', path: `/files/${current.id}` })}
            />
          )}
        </div>
      )}
    </div>
  );
}

async function save(file: Pick<Stored, 'id' | 'name'>) {
  try {
    const url = URL.createObjectURL(await api.blob(`/files/${file.id}`));
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch (error) {
    toast.error(error instanceof Error ? error.message : 'The file could not be opened.');
  }
}

export const DownloadLink = ({ file }: { file: Pick<Stored, 'id' | 'name'> }) => (
  <button
    type="button"
    className="min-h-11 cursor-pointer text-left break-all text-brand underline"
    onClick={() => void save(file)}
  >
    {file.name}
  </button>
);

/** A short list of documents on a record. */
export function Documents({
  purpose,
  ownerId,
  canAdd,
}: {
  purpose: Purpose;
  ownerId: string;
  canAdd: boolean;
}) {
  const files = useGet<Stored[]>(`/files?purpose=${purpose}&ownerId=${ownerId}`);
  const action = useAction();
  if (files.error) return <Alert>{files.error.message}</Alert>;
  const list = files.data?.data ?? [];
  return (
    <div className="grid gap-2">
      {list.length === 0 && <p className="text-muted">No documents yet.</p>}
      <ul className="divide-y divide-line">
        {list.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
            <DownloadLink file={f} />
            {canAdd && (
              <Button
                variant="secondary"
                disabled={action.isPending}
                onClick={() => action.mutate({ method: 'DELETE', path: `/files/${f.id}` })}
              >
                Remove
              </Button>
            )}
          </li>
        ))}
      </ul>
      {canAdd && (
        <UploadButton
          purpose={purpose}
          ownerId={ownerId}
          label="Add a file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
        />
      )}
    </div>
  );
}
