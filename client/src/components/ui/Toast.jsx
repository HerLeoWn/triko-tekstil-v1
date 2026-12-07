import { useCallback, useEffect, useRef, useState } from 'react';
import { get } from '../../lib/istek.js';

const GOSTERIM_MS = 6000;
const MAX_TOAST = 3;

export function useToastlar() {
  const [liste, setListe] = useState([]);
  const son = useRef(new Date().toISOString());

  useEffect(() => {
    let iptal = false;
    const cek = () => {
      get(`/api/toast?since=${encodeURIComponent(son.current)}`)
        .then((rows) => {
          if (iptal || !Array.isArray(rows) || rows.length === 0) return;
          son.current = rows[rows.length - 1].tarih;
          setListe((e) => [...e, ...rows].slice(-MAX_TOAST));
        })
        .catch(() => {});
    };
    cek();
    const t = setInterval(cek, 10000);
    return () => {
      iptal = true;
      clearInterval(t);
    };
  }, []);

  const kapat = useCallback((id) => setListe((e) => e.filter((x) => x.id !== id)), []);
  return { liste, kapat };
}

function ToastKarti({ t, kapat }) {
  useEffect(() => {
    const zamanlayici = setTimeout(() => kapat(t.id), GOSTERIM_MS);
    return () => clearTimeout(zamanlayici);
  }, [t.id, kapat]);

  return (
    <div className="card pointer-events-auto w-full animate-fadeUp border-l-4 border-accent p-3.5 sm:p-4 shadow-lift">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent text-sm font-bold">
          ✓
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">{t.baslik}</p>
          {t.metin && <p className="mt-0.5 line-clamp-2 text-xs sm:text-sm text-ink-muted">{t.metin}</p>}
        </div>
        <button
          type="button"
          onClick={() => kapat(t.id)}
          className="shrink-0 p-1 text-lg leading-none text-ink-muted hover:text-ink"
          aria-label="Kapat"
        >
          ×
        </button>
      </div>
    </div>
  );
}

export function ToastKapsul({ liste, kapat }) {
  if (!liste.length) return null;
  const gorunen = liste.slice(-MAX_TOAST);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:top-6 sm:w-96"
    >
      {gorunen.map((t) => (
        <ToastKarti key={t.id} t={t} kapat={kapat} />
      ))}
    </div>
  );
}
