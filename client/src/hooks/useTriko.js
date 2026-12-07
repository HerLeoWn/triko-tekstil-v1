import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export const enc = encodeURIComponent;

const BOS_VERI = {
  stok: null, cuvallar: [], giden: [], biten: [], hareket: [],
  yedekler: [], geriAl: null, uyari: null, kullanicilar: [],
  depolar: [], urunler: [], gelen: [], gorevler: [], fason_hareketleri: [],
};

const ARALIK = 5000;

export function useTriko({ yonetici = true, q = '', cuvalDurum = '', esik = 5, gun = 7 } = {}) {
  const [data, setData] = useState(BOS_VERI);
  const [canli, setCanli] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [
        stok, cuvallar, giden, biten, hareket,
        yedekler, geriAl, uyari, kullanicilar,
        depolar, urunler, gorevler,
      ] = await Promise.all([
        api.get(`/api/stok?q=${enc(q)}`).catch(() => null),
        api.get(`/api/cuvallar?q=${enc(q)}&durum=${enc(cuvalDurum)}`).catch(() => []),
        api.get(`/api/giden?q=${enc(q)}`).catch(() => []),
        api.get(`/api/biten?q=${enc(q)}`).catch(() => []),
        api.get('/api/hareketler').catch(() => []),
        yonetici ? api.get('/api/yedek').catch(() => []) : Promise.resolve([]),
        api.get('/api/geri-al').catch(() => null),
        api.get(`/api/uyari?esik=${esik}&gun=${gun}`).catch(() => null),
        yonetici ? api.get('/api/kullanicilar').catch(() => []) : Promise.resolve([]),
        api.get('/api/depolar').catch(() => []),
        api.get('/api/urunler').catch(() => []),
        api.get('/api/gorevler').catch(() => []),
      ]);
      const listeGorev = Array.isArray(gorevler) ? gorevler : [];
      setData({
        stok, cuvallar, giden, biten, hareket,
        yedekler, geriAl, uyari, kullanicilar,
        depolar: Array.isArray(depolar) ? depolar : (stok?.depolar || []),
        urunler: Array.isArray(urunler) ? urunler : [],
        gelen: listeGorev,
        gorevler: listeGorev,
        fason_hareketleri: listeGorev,
      });
      setCanli(true);
    } catch {
      setCanli(false);
    }
  }, [q, cuvalDurum, esik, gun, yonetici]);

  useEffect(() => {
    refresh();
    const t = setInterval(() => { if (!document.hidden) refresh(); }, ARALIK);
    const gorunur = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange', gorunur);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', gorunur);
    };
  }, [refresh]);

  const run = async (fnOrAction, payload = {}) => {
    try {
      if (typeof fnOrAction === 'function') {
        await fnOrAction();
      } else {
        switch (fnOrAction) {
          case 'ekleCuval': {
            const items = payload.items || [payload];
            for (const r of items) await api.post('/api/cuvallar', r);
            break;
          }
          case 'guncelleCuval': {
            const { id, ...rest } = payload;
            await api.put(`/api/cuvallar/${id}`, rest);
            break;
          }
          case 'silGrup':
            await api.del(`/api/urun/${enc(payload.kod)}`);
            break;

          case 'ekleGiden':
            await api.post('/api/giden', payload);
            break;
          case 'guncelleGiden': {
            const { id, ...rest } = payload;
            await api.put(`/api/giden/${id}`, rest);
            break;
          }
          case 'silGiden':
            await api.del(`/api/giden/${payload.id}`);
            break;
          case 'silGidenToplu':
            for (const id of (payload.ids || [])) await api.del(`/api/giden/${id}`);
            break;

          case 'geriAlBiten':
            await api.post('/api/geri-al', payload);
            break;
          case 'silBiten':
            await api.del(`/api/giden/${payload.id}`);
            break;

          case 'onaylaGelen':
            await api.post(`/api/gorevler/${payload.id}/kabul`);
            break;
          case 'reddetGelen':
            await api.post(`/api/gorevler/${payload.id}/reddet`, { neden: payload.sebep ?? '' });
            break;
          case 'bildirGelenMal':
            await api.post('/api/gorevler', payload);
            break;
          case 'guncelleFasonHareket': {
            const { id, ...rest } = payload;
            await api.put(`/api/gorevler/${id}`, rest);
            break;
          }

          case 'ekleKullanici':
            await api.post('/api/kullanicilar', payload);
            break;
          case 'guncelleKullanici': {
            const { id, ...rest } = payload;
            await api.put(`/api/kullanicilar/${id}`, rest);
            break;
          }
          case 'silKullanici':
            await api.del(`/api/kullanicilar/${payload.id}`);
            break;

          default:
            console.warn('Tanımsız aksiyon:', fnOrAction, payload);
        }
      }
      await refresh();
    } catch (e) {
      if (e.status !== 401) alert(e.message);
      throw e;
    }
  };

  return { data, canli, refresh, run };
}
