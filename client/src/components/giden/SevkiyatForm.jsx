import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import SlideOver from '../ui/SlideOver';
import { api } from '../../api.js';
import { swatch } from '../../renk.js';

const DEFAULT_KALEM = {
  depoId: '',
  depoAdi: '',
  kod: '',
  urunAdi: '',
  renk: '',
  gidenSeri: '',
  cuvalIciSeri: 10,
  askilik: false,
};

export default function SevkiyatForm({
  isOpen,
  onClose,
  onSubmit,
  initialData = {},
  depolar = [],
  stokData = null,
  loading = false,
  submitting = false,
}) {
  const [tarih, setTarih] = useState(initialData.tarih || new Date().toLocaleDateString('sv-SE'));
  const [saat, setSaat] = useState(initialData.saat || new Date().toTimeString().slice(0, 5));
  const [canliStok, setCanliStok] = useState(stokData);
  const [kalemler, setKalemler] = useState([{ ...DEFAULT_KALEM }]);
  const [errors, setErrors] = useState({});

  // Form her açıldığında en güncel anlık stoğu çek
  useEffect(() => {
    if (!isOpen) return;
    if (stokData) setCanliStok(stokData);
    api.get('/api/stok').then(setCanliStok).catch(() => {});
  }, [isOpen, stokData]);

  const wasOpenRef = useRef(false);

  // Panel sadece ilk açıldığında formu hazırla (arka plan polling seçimleri sıfırlamasın)
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    if (initialData && initialData.id) {
      setTarih(initialData.tarih || new Date().toLocaleDateString('sv-SE'));
      setSaat(initialData.saat || new Date().toTimeString().slice(0, 5));
      const eslesenDepo = depolar.find(
        (d) => d.ad === initialData.depo || String(d.id) === String(initialData.depo_id)
      );
      setKalemler([
        {
          depoId: eslesenDepo ? String(eslesenDepo.id) : '',
          depoAdi: eslesenDepo?.ad || initialData.depo || '',
          kod: initialData.urun || initialData.kod || '',
          urunAdi: '',
          renk: initialData.renk && initialData.renk !== '-' ? initialData.renk : '',
          gidenSeri: initialData.toplamSeri || initialData.seri || '',
          cuvalIciSeri: initialData.cuvalIci || 10,
          askilik: String(initialData.ozet || '').toLowerCase().includes('askılık: evet'),
        },
      ]);
    } else {
      setTarih(new Date().toLocaleDateString('sv-SE'));
      setSaat(new Date().toTimeString().slice(0, 5));
      setKalemler([{ ...DEFAULT_KALEM }]);
    }
    setErrors({});
  }, [isOpen, initialData, depolar]);

  const depoListesi = useMemo(() => {
    const kaynak = canliStok?.depolar?.length ? canliStok.depolar : depolar;
    return [...kaynak].sort((a, b) => (a.sira ?? 0) - (b.sira ?? 0));
  }, [canliStok, depolar]);

  const stokGruplari = useMemo(() => canliStok?.groups || [], [canliStok]);

  // Seçili depoda stoğu olan ürünleri getir
  const getUrunlerForDepo = useCallback(
    (depoId) => {
      if (!depoId) return [];
      return stokGruplari
        .filter((g) => Number(g.depoSeri?.[String(depoId)] || 0) > 0)
        .map((g) => ({
          kod: g.kod,
          ad: g.ad || '',
          depoSeri: Number(g.depoSeri?.[String(depoId)] || 0),
          renks: g.renks || [],
        }));
    },
    [stokGruplari]
  );

  // Seçili depo + ürüne ait stoktaki renkleri getir
  const getRenklerForUrun = useCallback(
    (depoId, kod) => {
      if (!depoId || !kod) return [];
      const grup = stokGruplari.find((g) => g.kod.toLowerCase() === kod.trim().toLowerCase());
      if (!grup) return [];
      return (grup.renks || [])
        .map((r) => ({
          renk: r.renk,
          mevcutSeri: Number(r.depoSeri?.[String(depoId)] || 0),
        }))
        .filter((r) => r.mevcutSeri > 0)
        .sort((a, b) => b.mevcutSeri - a.mevcutSeri);
    },
    [stokGruplari]
  );

  const validate = useCallback(() => {
    const newErrors = {};

    if (!tarih) newErrors.tarih = 'Tarih zorunludur';
    if (!saat) newErrors.saat = 'Saat zorunludur';

    // Aynı depo + kod + renk toplam isteğini hesapla (birden fazla satır girilirse stok aşımı olmasın)
    const toplamIstek = {};
    kalemler.forEach((k) => {
      if (k.depoId && k.kod && k.renk && Number(k.gidenSeri) > 0) {
        const key = `${k.depoId}__${k.kod.toLowerCase()}__${k.renk.toLowerCase()}`;
        toplamIstek[key] = (toplamIstek[key] || 0) + Number(k.gidenSeri);
      }
    });

    kalemler.forEach((kalem, idx) => {
      if (!kalem.depoId) newErrors[`depo_${idx}`] = 'Depo seçiniz';
      if (!kalem.kod) newErrors[`urun_${idx}`] = 'Ürün seçiniz';
      if (!kalem.renk) newErrors[`renk_${idx}`] = 'Renk seçiniz';

      const seriSayisi = Number(kalem.gidenSeri) || 0;
      if (seriSayisi <= 0) {
        newErrors[`miktar_${idx}`] = 'Giden seri giriniz';
      } else if (!initialData?.id && kalem.depoId && kalem.kod && kalem.renk) {
        const renkList = getRenklerForUrun(kalem.depoId, kalem.kod);
        const eslesen = renkList.find((r) => r.renk.toLowerCase() === kalem.renk.toLowerCase());
        const mevcut = eslesen ? eslesen.mevcutSeri : 0;
        const key = `${kalem.depoId}__${kalem.kod.toLowerCase()}__${kalem.renk.toLowerCase()}`;
        if (toplamIstek[key] > mevcut) {
          newErrors[`miktar_${idx}`] = `Stokta yalnızca ${mevcut} seri var`;
        }
      }
    });

    if (kalemler.length === 0) newErrors.kalemler = 'En az bir kalem ekleyiniz';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [tarih, saat, kalemler, getRenklerForUrun, initialData]);

  const addKalem = useCallback(() => {
    setKalemler((prev) => [...prev, { ...DEFAULT_KALEM }]);
  }, []);

  const removeKalem = useCallback((index) => {
    setKalemler((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }, []);

  const updateKalem = useCallback((index, patch) => {
    setKalemler((prev) => prev.map((k, i) => (i === index ? { ...k, ...patch } : k)));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`depo_${index}`];
      delete next[`urun_${index}`];
      delete next[`renk_${index}`];
      delete next[`miktar_${index}`];
      return next;
    });
  }, []);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!validate()) return;

      // Düzenleme modunda tekli kayıt güncellemesi
      if (initialData && initialData.id) {
        const k = kalemler[0];
        onSubmit?.({
          kod: k.kod.trim(),
          renk: k.renk.trim(),
          seri: Number(k.gidenSeri) || 0,
          depoId: Number(k.depoId),
          cuvalIci: Number(k.cuvalIciSeri) || 0,
          askilik: Boolean(k.askilik),
        });
        return;
      }

      // Yeni sevkiyat: Aynı (kod + depoId) kalemlerini grupla ve stok: true ile göndererek otomatik stoktan düş
      const grupMap = new Map();
      kalemler.forEach((k) => {
        const gKey = `${k.depoId}__${k.kod.trim().toLowerCase()}`;
        if (!grupMap.has(gKey)) {
          grupMap.set(gKey, {
            kod: k.kod.trim(),
            depoId: Number(k.depoId),
            satirlar: [],
          });
        }
        const gidenSeri = Number(k.gidenSeri) || 0;
        const cuvalIci = Number(k.cuvalIciSeri) || 0;
        grupMap.get(gKey).satirlar.push({
          renk: k.renk.trim(),
          seri: gidenSeri,
          stok: true, // Otomatik stoktan düş
          cuvalIciSeri: cuvalIci,
          askilik: Boolean(k.askilik),
          ozet: `Çuval içi: ${cuvalIci} seri · Askılık: ${k.askilik ? 'Evet' : 'Hayır'}`,
        });
      });

      onSubmit?.({
        tarih: `${tarih}T${saat}`,
        gruplar: Array.from(grupMap.values()),
      });
    },
    [tarih, saat, kalemler, validate, onSubmit, initialData]
  );

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title={initialData?.id ? 'Sevkiyatı Düzenle' : 'Yeni Sevkiyat'}
      width="760px"
      footer={
        <div className="flex w-full justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="btn-ghost"
          >
            İptal
          </button>
          <button
            type="submit"
            form="sevkiyat-form"
            disabled={submitting || loading}
            className="btn"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Kaydediliyor...' : 'Kaydet ve Stoktan Düş'}
          </button>
        </div>
      }
    >
      <form id="sevkiyat-form" onSubmit={handleSubmit} className="space-y-5">
        {/* Tarih ve Saat */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="input-group">
            <label htmlFor="tarih" className="label">Tarih *</label>
            <input
              id="tarih"
              type="date"
              value={tarih}
              onChange={(e) => setTarih(e.target.value)}
              className={`inp ${errors.tarih ? 'border-danger' : ''}`}
              required
            />
            {errors.tarih && <p className="text-xs text-danger">{errors.tarih}</p>}
          </div>

          <div className="input-group">
            <label htmlFor="saat" className="label">Saat *</label>
            <input
              id="saat"
              type="time"
              value={saat}
              onChange={(e) => setSaat(e.target.value)}
              className={`inp ${errors.saat ? 'border-danger' : ''}`}
              required
            />
            {errors.saat && <p className="text-xs text-danger">{errors.saat}</p>}
          </div>
        </div>

        {/* Sevkiyat Kalemleri */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="section-title">Sevkiyat Kalemleri</h3>
              <p className="text-xs text-ink-muted">
                Seçilen depo, ürün ve renkteki seri adedi kaydedildiğinde stoktan otomatik düşülür
              </p>
            </div>
            {!initialData?.id && (
              <button
                type="button"
                onClick={addKalem}
                className="btn btn-sm gap-1.5 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Satır Ekle</span>
              </button>
            )}
          </div>

          <div className="space-y-3" role="list" aria-label="Sevkiyat kalemleri">
            {kalemler.map((kalem, idx) => (
              <KalemRow
                key={idx}
                index={idx}
                kalem={kalem}
                depolar={depoListesi}
                urunler={getUrunlerForDepo(kalem.depoId)}
                renkler={getRenklerForUrun(kalem.depoId, kalem.kod)}
                errors={errors}
                onUpdate={updateKalem}
                onRemove={() => removeKalem(idx)}
                canRemove={!initialData?.id && kalemler.length > 1}
              />
            ))}
          </div>
        </div>

        {Object.keys(errors).length > 0 && (
          <div className="p-3 rounded-lg bg-danger-soft border border-danger text-danger text-sm" role="alert">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Lütfen seçili depo ve renk stok miktarlarını kontrol edin.</span>
            </div>
          </div>
        )}
      </form>
    </SlideOver>
  );
}

function KalemRow({ index, kalem, depolar, urunler, renkler, errors, onUpdate, onRemove, canRemove }) {
  const depoError = errors[`depo_${index}`];
  const urunError = errors[`urun_${index}`];
  const renkError = errors[`renk_${index}`];
  const miktarError = errors[`miktar_${index}`];

  const seciliRenkObj = renkler.find((r) => r.renk.toLowerCase() === (kalem.renk || '').toLowerCase());
  const mevcutStokSeri = seciliRenkObj ? seciliRenkObj.mevcutSeri : null;

  const gidenSeriNum = Number(kalem.gidenSeri) || 0;
  const cuvalIciNum = Number(kalem.cuvalIciSeri) || 0;
  const tahminiCuval = cuvalIciNum > 0 && gidenSeriNum > 0 ? Math.floor(gidenSeriNum / cuvalIciNum) : 0;

  return (
    <div
      className={`rounded-xl border p-4 transition-colors space-y-3 ${
        miktarError || depoError || urunError || renkError
          ? 'border-danger bg-danger-soft/20'
          : 'border-border bg-surface'
      }`}
      role="listitem"
    >
      {/* 1. Satır: Depo + Ürün + Renk + Sil */}
      <div className="flex items-start gap-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          {/* Depo */}
          <div className="input-group">
            <label className="label">Depo *</label>
            <select
              value={kalem.depoId}
              onChange={(e) => {
                const depoId = e.target.value;
                const depo = depolar.find((d) => String(d.id) === String(depoId));
                onUpdate(index, {
                  depoId,
                  depoAdi: depo?.ad || '',
                  kod: '',
                  urunAdi: '',
                  renk: '',
                });
              }}
              className={`inp ${depoError ? 'border-danger' : ''}`}
            >
              <option value="">Depo seçiniz...</option>
              {depolar.map((d) => (
                <option key={d.id} value={String(d.id)}>{d.ad}</option>
              ))}
            </select>
            {depoError && <p className="text-xs text-danger">{depoError}</p>}
          </div>

          {/* Ürün */}
          <div className="input-group">
            <label className="label">Ürün *</label>
            <select
              value={kalem.kod}
              onChange={(e) => {
                const kod = e.target.value;
                const urun = urunler.find((u) => u.kod === kod);
                onUpdate(index, {
                  kod,
                  urunAdi: urun?.ad || '',
                  renk: '',
                });
              }}
              className={`inp ${urunError ? 'border-danger' : ''}`}
              disabled={!kalem.depoId}
            >
              <option value="">
                {!kalem.depoId
                  ? 'Önce depo seçin...'
                  : urunler.length === 0
                  ? 'Bu depoda stok yok'
                  : 'Ürün seçiniz...'}
              </option>
              {urunler.map((u) => (
                <option key={u.kod} value={u.kod}>
                  {u.kod} {u.ad ? `- ${u.ad}` : ''} ({u.depoSeri} seri)
                </option>
              ))}
            </select>
            {urunError && <p className="text-xs text-danger">{urunError}</p>}
          </div>

          {/* Renk (Anlık Stoktan) */}
          <div className="input-group">
            <label className="label">Renk *</label>
            <select
              value={kalem.renk}
              onChange={(e) => onUpdate(index, { renk: e.target.value })}
              className={`inp ${renkError ? 'border-danger' : ''}`}
              disabled={!kalem.kod}
            >
              <option value="">
                {!kalem.kod
                  ? 'Önce ürün seçin...'
                  : renkler.length === 0
                  ? 'Stokta renk yok'
                  : 'Renk seçiniz...'}
              </option>
              {renkler.map((r) => (
                <option key={r.renk} value={r.renk}>
                  {r.renk} ({r.mevcutSeri} seri)
                </option>
              ))}
            </select>
            {renkError && <p className="text-xs text-danger">{renkError}</p>}
          </div>
        </div>

        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="mt-6 p-2 rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors shrink-0"
            aria-label={`${index + 1}. satırı sil`}
            title="Satırı sil"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Seçili Rengin Anlık Stok Rozeti */}
      {kalem.renk && mevcutStokSeri !== null && (
        <div className="flex items-center gap-2 text-xs">
          <span
            className="inline-flex items-center px-2.5 py-0.5 rounded-lg font-medium"
            style={{ background: swatch(kalem.renk).bg, color: swatch(kalem.renk).fg }}
          >
            {kalem.renk}
          </span>
          <span className="text-ink-muted">
            {kalem.depoAdi} deposunda anlık stok: <b className="text-primary tabular-nums">{mevcutStokSeri} seri</b>
          </span>
        </div>
      )}

      {/* 2. Satır: Kaç Seri Gitti + Çuval İçi Seri Kaç + Askılık Gönderildi mi */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div className="input-group">
          <label className="label">Kaç Seri Gitti *</label>
          <input
            type="number"
            min="1"
            max={mevcutStokSeri ?? undefined}
            placeholder={mevcutStokSeri ? `Maks: ${mevcutStokSeri}` : 'Örn: 100'}
            value={kalem.gidenSeri}
            onChange={(e) => onUpdate(index, { gidenSeri: e.target.value })}
            className={`inp tabular-nums ${miktarError ? 'border-danger' : ''}`}
          />
          {miktarError && <p className="text-xs text-danger">{miktarError}</p>}
        </div>

        <div className="input-group">
          <label className="label">Çuval İçi Seri Kaç</label>
          <input
            type="number"
            min="1"
            placeholder="Örn: 10"
            value={kalem.cuvalIciSeri}
            onChange={(e) => onUpdate(index, { cuvalIciSeri: e.target.value })}
            className="inp tabular-nums"
          />
        </div>

        <label
          className={`flex items-center justify-between gap-2 px-3.5 h-[42px] rounded-xl border cursor-pointer select-none transition-colors ${
            kalem.askilik
              ? 'border-primary bg-primary-soft/40 text-primary font-medium'
              : 'border-border bg-surface-alt text-ink-muted hover:border-primary/40'
          }`}
        >
          <span className="text-xs sm:text-sm">Askılık gönderildi mi?</span>
          <div className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={!!kalem.askilik}
              onChange={(e) => onUpdate(index, { askilik: e.target.checked })}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            <span className="text-xs font-semibold">
              {kalem.askilik ? 'Evet' : 'Hayır'}
            </span>
          </div>
        </label>
      </div>

      {/* Canlı Özet Satırı */}
      {(kalem.depoAdi || gidenSeriNum > 0) && (
        <div className="pt-2 border-t border-border/60 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
          <span className="font-semibold text-ink">{kalem.depoAdi || 'Depo seçilmedi'}</span>
          {kalem.kod && (
            <>
              <span>·</span>
              <span className="font-medium text-ink">
                {kalem.kod} {kalem.renk ? `(${kalem.renk})` : ''}
              </span>
            </>
          )}
          <span>·</span>
          <span className="font-semibold text-primary">{gidenSeriNum} seri gitti</span>
          {cuvalIciNum > 0 && (
            <>
              <span>·</span>
              <span>
                çuval içi seri <b className="text-ink">{cuvalIciNum}</b>
                {tahminiCuval > 0 ? ` (${tahminiCuval} çuval)` : ''}
              </span>
            </>
          )}
          <span>·</span>
          <span>
            askılık gönderildi mi:{' '}
            <b className={kalem.askilik ? 'text-primary' : 'text-ink'}>
              {kalem.askilik ? 'evet' : 'hayır'}
            </b>
          </span>
        </div>
      )}
    </div>
  );
}
