import { useCallback, useEffect, useRef } from 'react';

// Each source owns one request. Superseded work cannot publish a late result.
export function useLatestRequest() {
  const current = useRef<AbortController | null>(null);
  const cancel = useCallback(() => current.current?.abort(), []);
  useEffect(() => cancel, [cancel]);
  const begin = useCallback(() => {
    cancel();
    current.current = new AbortController();
    return current.current.signal;
  }, [cancel]);
  return [begin, cancel] as const;
}
