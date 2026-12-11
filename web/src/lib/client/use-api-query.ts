'use client';
import { useCallback, useEffect, useState } from 'react';
import type { UiErrorKey } from './errors';

export function useApiQuery<T>(load: (signal: AbortSignal) => Promise<T>, refreshKey = 0) {
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((value) => value + 1), []);
  const [state, setState] = useState<{ data: T | null; pending: boolean; error: UiErrorKey | null }>({
    data: null,
    pending: true,
    error: null
  });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, pending: true, error: null });
    void load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ data, pending: false, error: null });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ data: null, pending: false, error: 'errors.unavailable' });
      });
    return () => controller.abort();
  }, [load, refreshKey, revision]);
  return { ...state, reload };
}
