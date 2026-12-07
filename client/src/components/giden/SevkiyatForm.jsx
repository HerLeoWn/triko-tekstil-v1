import { useState, useCallback, useEffect, useMemo } from 'react';
import { Plus, Trash2, Copy, Clipboard, AlertCircle, CheckCircle, Loader2, X, ChevronDown } from 'lucide-react';
import SlideOver from '../ui/SlideOver';
import { Badge } from '../ui/Badge';

const DEFAULT_KALEM = {
  depoId: '',
  depoAdi: '',
  urunId: '',
  urunKodu: '',
  urunAdi: '',
  renk: '',
  seri: 0,
  cuval: 0,
  kismi: 0,
  not: '',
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
  const [arac, setArac] = useState(initialData.arac || '');
  const [not, setNot] = useState(initialData.not || '');
  const [kalemler, setKalemler] = useState(initialData.kalemler?.length ? initialData.kalemler : [DEFAULT_KALEM]);
  const [errors, setErrors] = useState({});
  const [pasteError, setPasteError] = useState(null);

  // Filter ürünler by selected depo for smart suggestions
  const getUrunlerForDepo = useCallback((depoId) => {
    if (!depoId) return urunler;
    return urunler.filter(u => u.depoId === depoId || !u.depoId);
  }, [urunler]);

  // Validate form
  const validate = useCallback(() => {
    const newErrors = {};

    if (!tarih) newErrors.tarih = 'Tarih zorunludur';
    if (!saat) newErrors.saat = 'Saat zorunludur';

    kalemler.forEach((kalem, idx) => {
      if (!kalem.depoId) newErrors[`depo_${idx}`] = 'Depo seçiniz';
      if (!kalem.urunId) newErrors[`urun_${idx}`] = 'Ürün seçiniz';
      const toplamSeri = (kalem.cuval || 0) * (kalem.seri || 0) + (kalem.kismi || 0);
      if (toplamSeri <= 0) newErrors[`miktar_${idx}`] = 'En az 1 seri giriniz';
    });

    if (kalemler.length === 0) newErrors.kalemler = 'En az bir kalem ekleyiniz';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [tarih, saat, kalemler]);

  // Add new kalem
  const addKalem = useCallback(() => {
    setKalemler((prev) => [...prev, { ...DEFAULT_KALEM }]);
  }, []);

  // Remove kalem
  const removeKalem = useCallback((index) => {
    setKalemler((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Update kalem field
  const updateKalem = useCallback((index, field, value) => {
    setKalemler((prev) => prev.map((k, i) => (i === index ? { ...k, [field]: value } : k)));
    // Clear error for this field
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`${field}_${index}`]; delete next[`depo_${index}`]; delete next[`urun_${index}`]; delete next[`miktar_${index}`];
      return next;
    });
  }, []);

  // Handle paste from Excel (tab-separated)
  const handlePaste = useCallback((e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text');
    const rows = text.trim().split('\n').map(r => r.split('\t').map(c => c.trim()));

    if (rows.length === 0 || rows[0].length < 4) {
      setPasteError('Geçersiz format. Beklenen: Depo\tÜrün\tRenk\tSeri\tÇuval\tKısmi\tNot');
      setTimeout(() => setPasteError(null), 5000);
      return;
    }

    const newKalemler = rows.map((row, idx) => {
      if (idx === 0 && row[0].toLowerCase().includes('depo')) return null; // Skip header
      const [depoAdi, urunKodu, renk, seri, cuval, kismi, not] = row;
      const depo = depolar.find(d => d.ad === depoAdi);
      const urun = urunler.find(u => u.kod === urunKodu || u.ad === urunKodu);
      return {
        depoId: depo?.id || '',
        depoAdi: depo?.ad || depoAdi,
        urunId: urun?.id || '',
        urunKodu: urun?.kod || urunKodu,
        urunAdi: urun?.ad || urunKodu,
        renk: renk || '',
        seri: parseInt(seri) || 0,
        cuval: parseInt(cuval) || 0,
        kismi: parseInt(kismi) || 0,
        not: not || '',
      };
    }).filter(Boolean);

    if (newKalemler.length > 0) {
      setKalemler(newKalemler);
      setPasteError(null);
    } else {
      setPasteError('Hiçbir geçerli satır bulunamadı');
      setTimeout(() => setPasteError(null), 5000);
    }
  }, [depolar, urunler]);

  // Copy kalemler as TSV for Excel
  const copyToExcel = useCallback(() => {
    const headers = ['Depo', 'Ürün Kodu', 'Renk', 'Seri', 'Çuval', 'Kısmi', 'Not'];
    const rows = kalemler.map(k => [
      k.depoAdi,
      k.urunKodu,
      k.renk,
      k.seri,
      k.cuval,
      k.kismi,
      k.not,
    ]);
    const tsv = [headers, ...rows].map(r => r.join('\t')).join('\n');
    navigator.clipboard.writeText(tsv);
  }, [kalemler]);

  // Calculate totals
  const totals = useMemo(() => {
    return kalemler.reduce((acc, k) => {
      const seri = (k.cuval || 0) * (k.seri || 0) + (k.kismi || 0);
      acc.toplamSeri += seri;
      acc.toplamCuval += k.cuval || 0;
      acc.toplamKismi += k.kismi || 0;
      acc.kalemSayisi += 1;
      return acc;
    }, { toplamSeri: 0, toplamCuval: 0, toplamKismi: 0, kalemSayisi: 0 });
  }, [kalemler]);

  // Handle submit
  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      tarih,
      saat,
      arac,
      not,
      kalemler: kalemler.map(k => ({
        depo_id: k.depoId,
        urun_id: k.urunId,
        seri: k.seri,
        cuval: k.cuval,
        kismi: k.kismi,
        not: k.not,
      })),
    };

    onSubmit?.(payload);
  }, [tarih, saat, arac, not, kalemler, validate, onSubmit]);

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title="Yeni Sevkiyat"
      width="800px"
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
      <form id="sevkiyat-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Header Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              aria-describedby={errors.tarih ? 'tarih-error' : undefined}
            />
            {errors.tarih && <p id="tarih-error" className="text-xs text-danger" role="alert">{errors.tarih}</p>}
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
              aria-describedby={errors.saat ? 'saat-error' : undefined}
            />
            {errors.saat && <p id="saat-error" className="text-xs text-danger" role="alert">{errors.saat}</p>}
          </div>

          <div className="input-group">
            <label htmlFor="arac" className="label">Araç Plakası</label>
            <input
              id="arac"
              type="text"
              value={arac}
              onChange={(e) => setArac(e.target.value.toUpperCase())}
              placeholder="34 ABC 123"
              className="inp"
              maxLength={20}
            />
          </div>
        </div>

        {/* Not field */}
        <div className="input-group">
          <label htmlFor="genel-not" className="label">Genel Not</label>
          <textarea
            id="genel-not"
            value={not}
            onChange={(e) => setNot(e.target.value)}
            placeholder="Sevkiyat ile ilgili notlar..."
            className="inp min-h-[80px]"
            rows={3}
          />
        </div>

        {/* Kalemler Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="section-title">Kalemler ({totals.kalemSayisi})</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyToExcel}
                className="btn-ghost btn-sm gap-1.5"
                title="Excel'e kopyala (TSV)"
              >
                <Copy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Kopyala</span>
              </button>
              <button
                type="button"
                onClick={addKalem}
                className="btn btn-sm gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Kalem Ekle</span>
              </button>
            </div>
          </div>

          {/* Paste zone */}
          <div
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
              pasteError ? 'border-danger bg-danger-soft' : 'border-border hover:border-accent hover:bg-accent-soft/50'
            }`}
            onPaste={handlePaste}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const text = e.dataTransfer.getData('text');
              if (text) {
                const event = new ClipboardEvent('paste', { clipboardData: { getData: () => text } });
                handlePaste(event);
              }
            }}
            role="region"
            aria-label="Excel'den yapıştırma alanı"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.focus(); }}}
          >
            {pasteError ? (
              <div className="flex items-center justify-center gap-2 text-danger">
                <AlertCircle className="h-5 w-5" />
                <span>{pasteError}</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-ink-muted">
                <Clipboard className="h-8 w-8 opacity-50" />
                <p className="text-sm">Excel'den kopyalayıp buraya yapıştırın (Ctrl+V)</p>
                <p className="text-[11px]">Sütunlar: Depo, Ürün Kodu, Renk, Seri, Çuval, Kısmi, Not</p>
              </div>
            )}
          </div>

          {/* Kalem list */}
          <div className="space-y-2" role="list" aria-label="Sevkiyat kalemleri">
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
                isLast={idx === kalemler.length - 1}
              />
            ))}
            {kalemler.length === 0 && (
              <div className="text-center py-8 text-ink-muted">
                <p>Henüz kalem eklenmedi. "Kalem Ekle" butonunu kullanın veya Excel'den yapıştırın.</p>
              </div>
            )}
          </div>

          {/* Totals summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-primary-soft/30 rounded-xl border border-border">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary tabular-nums">{totals.toplamSeri}</p>
              <p className="text-[11px] text-ink-muted">Toplam Seri</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-primary tabular-nums">{totals.toplamCuval}</p>
              <p className="text-[11px] text-ink-muted">Tam Çuval</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-warning tabular-nums">{totals.toplamKismi}</p>
              <p className="text-[11px] text-ink-muted">Kısmi Seri</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-ink tabular-nums">{totals.kalemSayisi}</p>
              <p className="text-[11px] text-ink-muted">Kalem Sayısı</p>
            </div>
          </div>
        </div>

        {/* Errors summary */}
        {Object.keys(errors).length > 0 && (
          <div className="p-3 rounded-lg bg-danger-soft border border-danger text-danger text-sm" role="alert">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Formda {Object.keys(errors).length} hata var. Lütfen kontrol edin.</span>
            </div>
          </div>
        )}
      </form>
    </SlideOver>
  );
}

// Kalem Row Component
function KalemRow({ index, kalem, depolar, urunler, errors, onUpdate, onRemove, isLast }) {
  const depoError = errors[`depo_${index}`];
  const urunError = errors[`urun_${index}`];
  const miktarError = errors[`miktar_${index}`];

  const selectedDepo = depolar.find(d => d.id === kalem.depoId);
  const selectedUrun = urunler.find(u => u.id === kalem.urunId);

  const seriToplam = (kalem.cuval || 0) * (kalem.seri || 0) + (kalem.kismi || 0);

  return (
    <div
      className={`rounded-xl border p-3 transition-colors ${
        miktarError ? 'border-danger bg-danger-soft/50' : 'border-border bg-surface'
      }`}
      role="listitem"
    >
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        {/* Depo */}
        <div className="input-group flex-1 min-w-0">
          <label className="label">Depo *</label>
          <select
            value={kalem.depoId}
            onChange={(e) => {
              const depoId = e.target.value;
              const depo = depolar.find(d => d.id === depoId);
              onUpdate(index, 'depoId', depoId);
              onUpdate(index, 'depoAdi', depo?.ad || '');
              // Reset ürün when depo changes
              onUpdate(index, 'urunId', '');
              onUpdate(index, 'urunKodu', '');
              onUpdate(index, 'urunAdi', '');
            }}
            className={`inp ${depoError ? 'border-danger' : ''}`}
            aria-invalid={!!depoError}
          >
            <option value="">Depo seçiniz...</option>
            {depolar.map(d => (
              <option key={d.id} value={d.id}>{d.ad}</option>
            ))}
          </select>
          {depoError && <p className="text-xs text-danger" role="alert">{depoError}</p>}
        </div>

        {/* Ürün */}
        <div className="input-group flex-1 min-w-0">
          <label className="label">Ürün *</label>
          <select
            value={kalem.urunId}
            onChange={(e) => {
              const urunId = e.target.value;
              const urun = urunler.find(u => u.id === urunId);
              onUpdate(index, 'urunId', urunId);
              onUpdate(index, 'urunKodu', urun?.kod || '');
              onUpdate(index, 'urunAdi', urun?.ad || '');
              onUpdate(index, 'renk', urun?.renk || '');
            }}
            className={`inp ${urunError ? 'border-danger' : ''}`}
            aria-invalid={!!urunError}
            disabled={!kalem.depoId}
          >
            <option value="">Önce depo seçiniz...</option>
            {urunler.map(u => (
              <option key={u.id} value={u.id}>{u.kod} - {u.ad} ({u.renk})</option>
            ))}
          </select>
          {urunError && <p className="text-xs text-danger" role="alert">{urunError}</p>}
        </div>

        {/* Renk */}
        <div className="input-group w-full sm:w-32 min-w-0">
          <label className="label">Renk</label>
          <input
            type="text"
            value={kalem.renk}
            onChange={(e) => onUpdate(index, 'renk', e.target.value)}
            className="inp"
            placeholder="Renk"
            readOnly={!!selectedUrun}
          />
        </div>

        {/* Seri per çuval */}
        <div className="input-group w-full sm:w-20 min-w-0">
          <label className="label">Seri/Çv</label>
          <input
            type="number"
            min="0"
            value={kalem.seri || ''}
            onChange={(e) => onUpdate(index, 'seri', parseInt(e.target.value) || 0)}
            className="inp text-center"
            aria-label="Çuval başına seri sayısı"
          />
        </div>

        {/* Çuval */}
        <div className="input-group w-full sm:w-20 min-w-0">
          <label className="label">Çuval</label>
          <input
            type="number"
            min="0"
            value={kalem.cuval || ''}
            onChange={(e) => onUpdate(index, 'cuval', parseInt(e.target.value) || 0)}
            className="inp text-center"
            aria-label="Tam çuval sayısı"
          />
        </div>

        {/* Kısmi */}
        <div className="input-group w-full sm:w-20 min-w-0">
          <label className="label">Kısmi</label>
          <input
            type="number"
            min="0"
            value={kalem.kismi || ''}
            onChange={(e) => onUpdate(index, 'kismi', parseInt(e.target.value) || 0)}
            className="inp text-center"
            aria-label="Kısmi seri sayısı"
          />
        </div>

        {/* Toplam Seri (calculated) */}
        <div className="input-group w-full sm:w-24 min-w-0">
          <label className="label">Toplam Seri</label>
          <div className="inp bg-surface-alt font-mono font-semibold text-center text-primary" aria-live="polite">
            {seriToplam}
          </div>
          {miktarError && <p className="text-xs text-danger" role="alert">{miktarError}</p>}
        </div>

        {/* Not */}
        <div className="input-group flex-1 min-w-0">
          <label className="label">Not</label>
          <input
            type="text"
            value={kalem.not}
            onChange={(e) => onUpdate(index, 'not', e.target.value)}
            className="inp"
            placeholder="Not"
          />
        </div>

        {/* Remove button */}
        <div className="flex-shrink-0 pt-5 sm:pt-0">
          <button
            type="button"
            onClick={onRemove}
            className="p-2 rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors focus-ring"
            aria-label={`${index + 1}. kalemi sil`}
            disabled={isLast && index === 0}
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// Need to import kalemler for the disabled check in remove button
// Fixed by passing it as prop or using context - for now let's fix the reference
// Actually, the KalemRow component references kalemler.length but it's not in scope
// Let me fix this by passing the length as a prop