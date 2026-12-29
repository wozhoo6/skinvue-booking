import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAsyncData } from './useAsyncData';

// The limits the API enforces (jpg, png, webp, 5 MB, 20 per clinic); checked here first for a quicker answer.
export const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
export const MEDIA_MAX_FILES = 20;

/** Why a file can't be uploaded, or null when it can. */
export function mediaFileProblem(file, count) {
  if (count >= MEDIA_MAX_FILES) return `This clinic already has ${MEDIA_MAX_FILES} photos. Delete one to add another.`;
  if (!MEDIA_TYPES.includes(file.type)) return 'Photos must be JPG, PNG or WebP.';
  if (file.size > MEDIA_MAX_BYTES) return 'Photos must be 5 MB or smaller.';
  return null;
}

/**
 * The photos of one clinic. upload() and remove() resolve to { ok: true } or { ok: false, message } and reload the list.
 * The photo links last an hour, so the list is fetched again when the tab becomes visible.
 */
export function useClinicMedia(placeId) {
  const { data, loading, error, reload } = useAsyncData(
    () => api.clinic.media.list(placeId, { limit: 100 }),
    [placeId]
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && reload();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  const run = useCallback(
    async (job) => {
      setBusy(true);
      try {
        await job();
        reload();
        return { ok: true };
      } catch (err) {
        return { ok: false, message: err?.message || 'Something went wrong. Please try again.' };
      } finally {
        setBusy(false);
      }
    },
    [reload]
  );

  const upload = useCallback(
    (file) => {
      const problem = mediaFileProblem(file, data?.media?.length ?? 0);
      return problem ? Promise.resolve({ ok: false, message: problem }) : run(() => api.clinic.media.upload(placeId, file));
    },
    [data, placeId, run]
  );
  const remove = useCallback((id) => run(() => api.clinic.media.remove(id)), [run]);

  return { media: data?.media || [], total: data?.total || 0, loading, error: error?.message, busy, upload, remove };
}
