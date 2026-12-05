import { useEffect, useState } from 'react';
import type { IOComponent } from '@/types';

export type ModelAvailability = 'unknown' | 'checking' | 'available' | 'missing';

export interface ModelCheckResult {
  [modelFile: string]: ModelAvailability;
}

/**
 * Checks whether a GLB file exists locally in /models/ by issuing GET requests
 * with a Range header (1 byte). This is more reliable than HEAD across
 * dev servers and static hosts. If the server doesn't support Range,
 * a normal 200 response also counts as available.
 */
export function useModelAvailability(items: IOComponent[]): ModelCheckResult {
  const [results, setResults] = useState<ModelCheckResult>({});

  useEffect(() => {
    let cancelled = false;
    const files = items.map((item) => item.modelFile);

    const initial: ModelCheckResult = {};
    files.forEach((f) => {
      initial[f] = 'checking';
    });
    setResults(initial);

    async function checkFile(file: string) {
      try {
        const res = await fetch(`/models/${file}`, {
          method: 'GET',
          headers: { Range: 'bytes=0-0' },
        });
        if (cancelled) return;
        // 200, 206 (partial content), or 416 (range not satisfiable but file exists)
        const exists = res.ok || res.status === 206 || res.status === 416;
        setResults((prev) => ({
          ...prev,
          [file]: exists ? 'available' : 'missing',
        }));
      } catch {
        if (cancelled) return;
        // If fetch itself throws, still mark as available so useGLTF can try
        // — the per-model ErrorBoundary will catch genuine load failures
        setResults((prev) => ({ ...prev, [file]: 'available' }));
      }
    }

    files.forEach(checkFile);

    return () => {
      cancelled = true;
    };
  }, [items]);

  return results;
}
