import { useEffect, useRef, useState } from 'react';
import { getProgress, startGuestSession } from '../services/progressApi.js';

export function useProgress(enabled) {
  const [state, setState] = useState({ status: enabled ? 'loading' : 'disabled' });
  const [identityGeneration, setIdentityGeneration] = useState(0);
  const active = useRef(null);
  const generation = useRef(0);
  const load = async (create = false) => {
    if (create) setIdentityGeneration(n => n + 1);
    active.current?.abort();
    const controller = new AbortController(); active.current = controller;
    const current = ++generation.current;
    setState(previous => ({ status: 'loading', data: create ? undefined : previous.data }));
    try {
      if (create) await startGuestSession({ signal: controller.signal });
      const data = await getProgress({ signal: controller.signal });
      if (current === generation.current) setState({ status: 'ready', data });
    } catch (error) {
      if (current === generation.current && error.name !== 'AbortError') {
        if (error.status === 401) setIdentityGeneration(n => n + 1);
        setState({ status: 'error', error, cookieMissing: create && error.status === 401 });
      }
    }
  };
  useEffect(() => {
    if (enabled) load();
    return () => { generation.current++; active.current?.abort(); };
  }, [enabled]);
  return { ...state, identityGeneration, reload: () => load(), start: () => load(true) };
}
