import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { fetchCoupleData, type CoupleData } from './story';

export type CoupleDataState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; data: CoupleData };

interface Store {
  state: CoupleDataState;
  /** Goes up after each successful load, so paged views can reload too. */
  version: number;
  /**
   * Loads the entries again; the current ones stay on screen meanwhile. `beforeShow` runs
   * just before the new entries are shown (or the load fails), in the same render: a
   * navigation there leaves the screen before it can show the entry as gone.
   */
  reload: (beforeShow?: () => void) => Promise<void>;
}

/** The partner's changes load when the page comes back to the front, at most this often. */
const FOCUS_RELOAD_MS = 30_000;

const CoupleDataContext = createContext<Store | null>(null);

/** One copy of the couple's chapters, milestones and moments for every signed-in screen. */
export function CoupleDataProvider({
  coupleId,
  children,
}: {
  coupleId: string;
  children: React.ReactNode;
}) {
  const [data, setData] = useState<CoupleData | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const latest = useRef(0);
  const loadedAt = useRef(0);

  const reload = useCallback(
    (beforeShow?: () => void) => {
      const request = ++latest.current;
      return fetchCoupleData(coupleId).then(
        (loaded) => {
          beforeShow?.();
          if (request !== latest.current) return;
          loadedAt.current = Date.now();
          setData(loaded);
          setFailed(false);
          setVersion((value) => value + 1);
        },
        () => {
          beforeShow?.();
          // A failed background reload keeps the entries already shown.
          if (request === latest.current) setFailed(true);
        },
      );
    },
    [coupleId],
  );

  // The provider is keyed by couple in App, so a new couple starts from an empty store.
  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const onFront = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - loadedAt.current < FOCUS_RELOAD_MS) return;
      void reload();
    };
    document.addEventListener('visibilitychange', onFront);
    window.addEventListener('focus', onFront);
    return () => {
      document.removeEventListener('visibilitychange', onFront);
      window.removeEventListener('focus', onFront);
    };
  }, [reload]);

  const store = useMemo<Store>(() => {
    let state: CoupleDataState;
    if (data) state = { status: 'ready', data };
    else if (failed) {
      state = {
        status: 'error',
        retry: () => {
          setFailed(false);
          void reload();
        },
      };
    } else state = { status: 'loading' };
    return { state, version, reload };
  }, [data, failed, version, reload]);

  return <CoupleDataContext.Provider value={store}>{children}</CoupleDataContext.Provider>;
}

function useStore(): Store {
  const store = useContext(CoupleDataContext);
  if (!store) throw new Error('useCoupleData needs a CoupleDataProvider');
  return store;
}

/** The couple's entries, loaded once for the whole app. */
export function useCoupleData(): CoupleDataState {
  return useStore().state;
}

/** `reload()` after a save, and the version that changes when the entries do. */
export function useCoupleReload(): Pick<Store, 'reload' | 'version'> {
  const { reload, version } = useStore();
  return { reload, version };
}
