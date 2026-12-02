import { useEffect, useRef } from 'react';

/**
 * Automatically refreshes a tab silently when it becomes active after any
 * matching API mutation (`crmDataChanged`), or on cross-tab changes while active.
 */
export function useAutoRefresh(refreshFn, isActive = true, watchPrefixes = null) {
  const dirtyRef = useRef(false);
  const isActiveRef = useRef(isActive);
  const refreshRef = useRef(refreshFn);
  const prefixesRef = useRef(watchPrefixes);

  isActiveRef.current = isActive;
  refreshRef.current = refreshFn;
  prefixesRef.current = watchPrefixes;

  useEffect(() => {
    const handleDataChanged = (e) => {
      const route = e?.detail?.route || '';
      const prefixes = prefixesRef.current;
      if (Array.isArray(prefixes) && prefixes.length > 0) {
        if (!prefixes.some((p) => route.startsWith(p))) return;
      }

      if (!isActiveRef.current) {
        dirtyRef.current = true;
      }
    };

    window.addEventListener('crmDataChanged', handleDataChanged);
    return () => window.removeEventListener('crmDataChanged', handleDataChanged);
  }, []);

  useEffect(() => {
    if (isActive && dirtyRef.current) {
      dirtyRef.current = false;
      refreshRef.current?.(true);
    }
  }, [isActive]);
}
