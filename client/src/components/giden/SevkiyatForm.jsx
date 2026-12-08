import { useState, useCallback, useMemo } from 'react';
import { Plus, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import SlideOver from '../ui/SlideOver';

const DEFAULT_KALEM = {
  depoId: '',
  depoAdi: '',
  urunId: '',
  urunKodu: '',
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
  urunler = [],
  loading = false,
  submitting = false,
}) {
  const [tarih, setTarih] = useState(initialData.tarih || new Date().toLocaleDateString('sv-SE'));
  const [saat, setSaat] = useState(initialData.saat || new Date().toTimeString().slice(0, 5));
  const [kalemler, setKalemler] = useState(
    initialData.kalemler?.length
      ? initialData.kalemler.map((k) => ({
          ...DEFAULT_KALEM,
          ...k,
          gidenSeri: k.gidenSeri ?? k.seri ?? '',
          cuvalIciSeri: k.cuvalIciSeri ?? 10,
          askilik: Boolean(k.askilik),
        }))
      : [{ ...DEFAULT_KALEM }]
  );
  const [errors, setErrors] = useState({});

  const getUrunlerForDepo = useCallback(
    (depoId) => {
      if (!depoId) return urunler;
      return urunler.filter((u) => String(u.depoId) === String(depoId) || !u.depoId);
    },
    [urunler]
  );

  const validate = useCallback(() => {
    const newErrors = {};

    if (!tarih) newErrors.tarih = 'Tarih zorunludur';
    if (!saat) newErrors.saat = 'Saat zorunludur';

    kalemler.forEach((kalem, idx) => {
      if (!kalem.depoId) newErrors[`depo_${idx}`] = 'Depo seçiniz';
      if (!kalem.urunId) newErrors[`urun_${idx}`] = 'Ürün seçiniz';
      const seriSayisi = Number(kalem.gidenSeri) || 0;
      if (seriSayisi <= 0) newErrors[`miktar_${idx}`] = 'Giden seri giriniz';
    });

    if (kalemler.length === 0) newErrors.kalemler = 'En az bir kalem ekleyiniz';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [tarih, saat, kalemler]);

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
      delete next[`miktar_${index}`];
      return next;
    });
  }, []);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!validate()) return;

      const payload = {
        tarih,
        saat,
        arac: '',
        not: '',
        kalemler: kalemler.map((k) => {
          const toplamSeri = Number(k.gidenSeri) || 0;
          const cuvalIci = Number(k.cuvalIciSeri) || 0;
          const tamCuval = cuvalIci > 0 ? Math.floor(toplamSeri / cuvalIci) : 0;
          const kismiSeri = cuvalIci > 0 ? toplamSeri % cuvalIci : toplamSeri;

          return {
            depo_id: k.depoId,
            urun_id: k.urunId,
            seri: cuvalIci > 0 ? cuvalIci : toplamSeri,
            cuval: tamCuval,
            kismi: kismiSeri,
            toplam_seri: toplamSeri,
            cuval_ici_seri: cuvalIci,
            askilik: k.askilik,
            not: `Askılık: ${k.askilik ? 'Evet' : 'Hayır'}${cuvalIci > 0 ? ` · Çuval içi: ${cuvalIci} seri` : ''}`,
          };
        }),
      };

      onSubmit?.(payload);
    },
    [tarih, saat, kalemler, validate, onSubmit]
  );

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title="Yeni Sevkiyat"
      width="720px"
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
            {submitting ? 'Kaydediliyor...' : 'Kaydet'}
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
              aria-invalid={!!errors.tarih}
            />
            {errors.tarih && <p className="text-xs text-danger" role="alert">{errors.tarih}</p>}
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
              aria-invalid={!!errors.saat}
            />
            {errors.saat && <p className="text-xs text-danger" role="alert">{errors.saat}</p>}
          </div>
        </div>

        {/* Sevkiyat Kalemleri */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="section-title">Sevkiyat Kalemleri</h3>
            <button
              type="button"
              onClick={addKalem}
              className="btn btn-sm gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Satır Ekle</span>
            </button>
          </div>

          <div className="space-y-3" role="list" aria-label="Sevkiyat kalemleri">
            {kalemler.map((kalem, idx) => (
              <KalemRow
                key={idx}
                index={idx}
                kalem={kalem}
                depolar={depolar}
                urunler={getUrunlerForDepo(kalem.depoId)}
                errors={errors}
                onUpdate={updateKalem}
                onRemove={() => removeKalem(idx)}
                canRemove={kalemler.length > 1}
              />
            ))}
          </div>
        </div>

        {Object.keys(errors).length > 0 && (
          <div className="p-3 rounded-lg bg-danger-soft border border-danger text-danger text-sm" role="alert">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Lütfen zorunlu alanları (Depo, Ürün ve Giden Seri) doldurun.</span>
            </div>
          </div>
        )}
      </form>
    </SlideOver>
  );
}

function KalemRow({ index, kalem, depolar, urunler, errors, onUpdate, onRemove, canRemove }) {
  const depoError = errors[`depo_${index}`];
  const urunError = errors[`urun_${index}`];
  const miktarError = errors[`miktar_${index}`];

  const gidenSeriNum = Number(kalem.gidenSeri) || 0;
  const cuvalIciNum = Number(kalem.cuvalIciSeri) || 0;
  const tahminiCuval = cuvalIciNum > 0 && gidenSeriNum > 0 ? Math.floor(gidenSeriNum / cuvalIciNum) : 0;

  return (
    <div
      className={`rounded-xl border p-4 transition-colors space-y-3 ${
        miktarError || depoError || urunError
          ? 'border-danger bg-danger-soft/20'
          : 'border-border bg-surface'
      }`}
      role="listitem"
    >
      {/* Üst Satır: Depo + Ürün + Sil */}
      <div className="flex items-start gap-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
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
                  urunId: '',
                  urunKodu: '',
                  urunAdi: '',
                  renk: '',
                });
              }}
              className={`inp ${depoError ? 'border-danger' : ''}`}
            >
              <option value="">Depo seçiniz...</option>
              {depolar.map((d) => (
                <option key={d.id} value={d.id}>{d.ad}</option>
              ))}
            </select>
            {depoError && <p className="text-xs text-danger">{depoError}</p>}
          </div>

          <div className="input-group">
            <label className="label">Ürün *</label>
            <select
              value={kalem.urunId}
              onChange={(e) => {
                const urunId = e.target.value;
                const urun = urunler.find((u) => String(u.id) === String(urunId));
                onUpdate(index, {
                  urunId,
                  urunKodu: urun?.kod || '',
                  urunAdi: urun?.ad || '',
                  renk: urun?.renk || '',
                });
              }}
              className={`inp ${urunError ? 'border-danger' : ''}`}
              disabled={!kalem.depoId}
            >
              <option value="">{kalem.depoId ? 'Ürün seçiniz...' : 'Önce depo seçiniz...'}</option>
              {urunler.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.kod} - {u.ad} {u.renk ? `(${u.renk})` : ''}
                </option>
              ))}
            </select>
            {urunError && <p className="text-xs text-danger">{urunError}</p>}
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

      {/* Alt Satır: Kaç Seri Gitti + Çuval İçi Seri + Askılık Gönderildi mi */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div className="input-group">
          <label className="label">Kaç Seri Gitti *</label>
          <input
            type="number"
            min="1"
            placeholder="Örn: 100"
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
          {kalem.urunKodu && (
            <>
              <span>·</span>
              <span className="font-medium text-ink">
                {kalem.urunKodu} {kalem.renk ? `(${kalem.renk})` : ''}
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
