import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export const enc = encodeURIComponent;

const BOS_VERI = {
  stok: null, cuvallar: [], giden: [], biten: [], hareket: [],
  yedekler: [], geriAl: null, uyari: null, kullanicilar: [],
  depolar: [], urunler: [], gelen: [], gorevler: [], fason_islemler: [],
  fasoncu_bildirimler: [], fasoncu_rotalar: [], depo_konum: null, ozet: null,
};

const ARALIK = 15000;

export function useTriko({ yonetici = true, fasoncu = false, muhasebe = false, q = '', cuvalDurum = '', esik = 5, gun = 7 } = {}) {
  const [data, setData] = useState(BOS_VERI);
  const [canli, setCanli] = useState(true);

  const refresh = useCallback(async (manuel = false) => {
    try {
      // Fasoncu rolü yalnızca /api/fasoncu/* ve /api/konum/depo uçlarına erişebilir (auth.js kuralı)
      if (fasoncu) {
        const [gelenMallar, islemler, rotalar, bildirimler, depolar, depoKonum] = await Promise.all([
          api.get('/api/fasoncu/gelen-mallar').catch(() => []),
          api.get('/api/fasoncu/islemler').catch(() => []),
          api.get('/api/fasoncu/rotalar').catch(() => []),
          api.get('/api/fasoncu/bildirimler').catch(() => []),
          api.get('/api/fasoncu/depolar').catch(() => []),
          api.get('/api/konum/depo').catch(() => null),
        ]);
        setData((prev) => ({
          ...prev,
          gelen: Array.isArray(gelenMallar) ? gelenMallar : [],
          fason_islemler: Array.isArray(islemler) ? islemler : [],
          fasoncu_rotalar: Array.isArray(rotalar) ? rotalar : [],
          fasoncu_bildirimler: Array.isArray(bildirimler) ? bildirimler : [],
          depolar: Array.isArray(depolar) ? depolar : [],
          depo_konum: depoKonum,
        }));
        setCanli(true);
        return;
      }

      const isAdmin = yonetici && !muhasebe;
      const [
        stok, cuvallar, giden, biten, hareket,
        yedekler, geriAl, uyari, kullanicilar,
        depolar, urunler, gelenMallar, gorevler, fasonIslemler, ozet,
      ] = await Promise.all([
        api.get(`/api/stok?q=${enc(q)}`).catch(() => null),
        api.get(`/api/cuvallar?q=${enc(q)}&durum=${enc(cuvalDurum)}`).catch(() => []),
        api.get(`/api/giden?q=${enc(q)}`).catch(() => []),
        api.get(`/api/biten?q=${enc(q)}`).catch(() => []),
        api.get('/api/hareketler').catch(() => []),
        (isAdmin && manuel !== "auto") ? api.get('/api/yedek').catch(() => []) : Promise.resolve(null),
        api.get('/api/geri-al').catch(() => null),
        api.get(`/api/uyari?esik=${esik}&gun=${gun}`).catch(() => null),
        isAdmin ? api.get('/api/kullanicilar').catch(() => []) : Promise.resolve([]),
        api.get('/api/depolar').catch(() => []),
        api.get('/api/urunler').catch(() => []),
        isAdmin ? api.get('/api/gelen-mallar').catch(() => []) : Promise.resolve([]),
        api.get('/api/gorevler').catch(() => []),
        isAdmin ? api.get('/api/fason-islemler').catch(() => []) : Promise.resolve([]),
        muhasebe ? api.get('/api/ozet').catch(() => null) : Promise.resolve(null),
      ]);

      setData((prev) => ({
        stok,
        cuvallar: Array.isArray(cuvallar) ? cuvallar : [],
        giden: Array.isArray(giden) ? giden : [],
        biten: Array.isArray(biten) ? biten : [],
        hareket: Array.isArray(hareket) ? hareket : [],
        yedekler: Array.isArray(yedekler) ? yedekler : undefined,
        geriAl,
        uyari,
        kullanicilar: Array.isArray(kullanicilar) ? kullanicilar : [],
        depolar: Array.isArray(depolar) ? depolar : (stok?.depolar || []),
        urunler: Array.isArray(urunler) ? urunler : [],
        gelen: Array.isArray(gelenMallar) ? gelenMallar : [],
        gorevler: Array.isArray(gorevler) ? gorevler : [],
        fason_islemler: Array.isArray(fasonIslemler) ? fasonIslemler : [],
        fasoncu_bildirimler: [],
        fasoncu_rotalar: [],
        depo_konum: null,
        ozet,
        yedekler: Array.isArray(yedekler) ? yedekler : prev.yedekler,
      }));
      setCanli(true);
      if (manuel === true || (manuel && typeof manuel === "object")) {
        window.trikoToast?.("Tüm tablo ve stok verileri tazelendi.", "Veriler Güncellendi");
      }
    } catch (err) {
      setCanli(false);
      if (manuel === true || (manuel && typeof manuel === "object")) {
        window.trikoToast?.(err?.message || "Sunucuya bağlanılamadı, tekrar deneniyor.", "Bağlantı Sorunu");
      }
    }
  }, [q, cuvalDurum, esik, gun, yonetici, fasoncu, muhasebe]);

  useEffect(() => {
    refresh();
    const t = setInterval(() => { if (!document.hidden) refresh("auto"); }, ARALIK);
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
          case "silCuval": {
            await (api.del ? api.del(`/api/cuvallar/${payload.id}`) : api.delete(`/api/cuvallar/${payload.id}`));
            break;
          }
          case 'silGrup':
            await api.del(`/api/urun/${enc(payload.kod)}`);
            break;

          case 'transferDepo':
            await api.post('/api/cuvallar/transfer', payload);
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

          case 'onaylaGelen':
            await api.post(`/api/gelen-mallar/${payload.id}/onay`);
            break;
          case 'reddetGelen':
            await api.post(`/api/gelen-mallar/${payload.id}/reddet`, { not: payload.sebep ?? '' });
            break;
          case 'girildiGelen':
            await api.post(`/api/gelen-mallar/${payload.id}/girildi`);
            break;
          case 'bildirGelenMal':
            await api.post('/api/fasoncu/gelen-mallar', payload);
            break;
          case 'baslaGelenMal':
            await api.post(`/api/fasoncu/gelen-mallar/${payload.id}/basla`);
            break;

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
      if (e.status !== 401) { if (window.trikoToast) window.trikoToast(e.message, "Hata"); else alert(e.message); }
      throw e;
    }
  };

  return { data, canli, refresh, run };
}
