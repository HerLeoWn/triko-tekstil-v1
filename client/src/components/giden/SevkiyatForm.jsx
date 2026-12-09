import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Plus, Trash2, AlertCircle, Loader2, PackagePlus } from 'lucide-react';
import SlideOver from '../ui/SlideOver';
import { api } from '../../api.js';
import { swatch } from '../../renk.js';

const yeniRenkSatiri = (renk = '') => ({
  renk,
  gidenSeri: '',
  cuvalIciSeri: 10,
  askilik: false,
});

const yeniModelBloku = () => ({
  depoId: '',
  depoAdi: '',
  kod: '',
  urunAdi: '',
  renkSatirlari: [yeniRenkSatiri()],
});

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
  const [tarih, setTarih] = useState(new Date().toLocaleDateString('sv-SE'));
  const [saat, setSaat] = useState(new Date().toTimeString().slice(0, 5));
  const [canliStok, setCanliStok] = useState(stokData);
  const [modeller, setModeller] = useState([yeniModelBloku()]);
  const [errors, setErrors] = useState({});
  const wasOpenRef = useRef(false);

  // Form her açıldığında en güncel anlık stoğu çek
  useEffect(() => {
    if (!isOpen) return;
    if (stokData) setCanliStok(stokData);
    api.get('/api/stok').then(setCanliStok).catch(() => {});
  }, [isOpen, stokData]);

  // Panel sadece ilk açıldığında formu hazırla (arka plan yenilemesi seçimleri sıfırlamasın)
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
      setModeller([
        {
          depoId: eslesenDepo ? String(eslesenDepo.id) : '',
          depoAdi: eslesenDepo?.ad || initialData.depo || '',
          kod: initialData.urun || initialData.kod || '',
          urunAdi: '',
          renkSatirlari: [
            {
              renk: initialData.renk && initialData.renk !== '-' ? initialData.renk : '',
              gidenSeri: initialData.toplamSeri || initialData.seri || '',
              cuvalIciSeri: initialData.cuvalIci || 10,
              askilik: String(initialData.ozet || '').toLowerCase().includes('askılık: evet'),
            },
          ],
        },
      ]);
    } else {
      setTarih(new Date().toLocaleDateString('sv-SE'));
      setSaat(new Date().toTimeString().slice(0, 5));
      setModeller([yeniModelBloku()]);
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

    // Aynı depo + kod + renk toplam isteğini hesapla
    const toplamIstek = {};
    modeller.forEach((m) => {
      m.renkSatirlari.forEach((r) => {
        if (m.depoId && m.kod && r.renk && Number(r.gidenSeri) > 0) {
          const key = `${m.depoId}__${m.kod.toLowerCase()}__${r.renk.toLowerCase()}`;
          toplamIstek[key] = (toplamIstek[key] || 0) + Number(r.gidenSeri);
        }
      });
    });

    modeller.forEach((model, mIdx) => {
      if (!model.depoId) newErrors[`depo_${mIdx}`] = 'Depo seçiniz';
      if (!model.kod) newErrors[`urun_${mIdx}`] = 'Ürün seçiniz';

      model.renkSatirlari.forEach((satir, rIdx) => {
        if (!satir.renk) newErrors[`renk_${mIdx}_${rIdx}`] = 'Renk seçiniz';
        const seriSayisi = Number(satir.gidenSeri) || 0;
        if (seriSayisi <= 0) {
          newErrors[`miktar_${mIdx}_${rIdx}`] = 'Seri giriniz';
        } else if (!initialData?.id && model.depoId && model.kod && satir.renk) {
          const renkList = getRenklerForUrun(model.depoId, model.kod);
          const eslesen = renkList.find((r) => r.renk.toLowerCase() === satir.renk.toLowerCase());
          const mevcut = eslesen ? eslesen.mevcutSeri : 0;
          const key = `${model.depoId}__${model.kod.toLowerCase()}__${satir.renk.toLowerCase()}`;
          if (toplamIstek[key] > mevcut) {
            newErrors[`miktar_${mIdx}_${rIdx}`] = `Stokta yalnızca ${mevcut} seri var`;
          }
        }
      });
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [tarih, saat, modeller, getRenklerForUrun, initialData]);

  // Model işlemleri
  const addModel = useCallback(() => {
    setModeller((prev) => [...prev, yeniModelBloku()]);
  }, []);

  const removeModel = useCallback((mIdx) => {
    setModeller((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== mIdx) : prev));
  }, []);

  const updateModel = useCallback((mIdx, patch) => {
    setModeller((prev) => prev.map((m, i) => (i === mIdx ? { ...m, ...patch } : m)));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`depo_${mIdx}`];
      delete next[`urun_${mIdx}`];
      return next;
    });
  }, []);

  // Model içi renk satırı işlemleri
  const addRenkSatiri = useCallback((mIdx, seciliRenk = '') => {
    setModeller((prev) =>
      prev.map((m, i) => {
        if (i !== mIdx) return m;
        // Eğer son satır boşsa ve hızlı rozete tıklandıysa doğrudan son satırı doldur
        const sonIdx = m.renkSatirlari.length - 1;
        if (seciliRenk && sonIdx >= 0 && !m.renkSatirlari[sonIdx].renk) {
          return {
            ...m,
            renkSatirlari: m.renkSatirlari.map((r, j) =>
              j === sonIdx ? { ...r, renk: seciliRenk } : r
            ),
          };
        }
        return {
          ...m,
          renkSatirlari: [...m.renkSatirlari, yeniRenkSatiri(seciliRenk)],
        };
      })
    );
  }, []);

  const removeRenkSatiri = useCallback((mIdx, rIdx) => {
    setModeller((prev) =>
      prev.map((m, i) => {
        if (i !== mIdx || m.renkSatirlari.length <= 1) return m;
        return {
          ...m,
          renkSatirlari: m.renkSatirlari.filter((_, j) => j !== rIdx),
        };
      })
    );
  }, []);

  const updateRenkSatiri = useCallback((mIdx, rIdx, patch) => {
    setModeller((prev) =>
      prev.map((m, i) => {
        if (i !== mIdx) return m;
        return {
          ...m,
          renkSatirlari: m.renkSatirlari.map((r, j) => (j === rIdx ? { ...r, ...patch } : r)),
        };
      })
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`renk_${mIdx}_${rIdx}`];
      delete next[`miktar_${mIdx}_${rIdx}`];
      return next;
    });
  }, []);

  // Genel özet hesaplama
  const genelOzet = useMemo(() => {
    let toplamSeri = 0;
    let toplamRenk = 0;
    modeller.forEach((m) => {
      m.renkSatirlari.forEach((r) => {
        const s = Number(r.gidenSeri) || 0;
        if (s > 0) {
          toplamSeri += s;
          toplamRenk += 1;
        }
      });
    });
    return { modelSayisi: modeller.length, toplamRenk, toplamSeri };
  }, [modeller]);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!validate()) return;

      // Düzenleme modu
      if (initialData && initialData.id) {
        const m = modeller[0];
        const r = m.renkSatirlari[0];
        onSubmit?.({
          kod: m.kod.trim(),
          renk: r.renk.trim(),
          seri: Number(r.gidenSeri) || 0,
          depoId: Number(m.depoId),
          cuvalIci: Number(r.cuvalIciSeri) || 0,
          askilik: Boolean(r.askilik),
        });
        return;
      }

      // Çoklu model + çoklu renk tek sevkiyat fişi olarak kaydet ve stoktan düş
      const gruplar = modeller.map((m) => ({
        kod: m.kod.trim(),
        depoId: Number(m.depoId),
        satirlar: m.renkSatirlari.map((r) => {
          const gidenSeri = Number(r.gidenSeri) || 0;
          const cuvalIci = Number(r.cuvalIciSeri) || 0;
          return {
            renk: r.renk.trim(),
            seri: gidenSeri,
            stok: true,
            cuvalIciSeri: cuvalIci,
            askilik: Boolean(r.askilik),
            ozet: `Çuval içi: ${cuvalIci} seri · Askılık: ${r.askilik ? 'Evet' : 'Hayır'}`,
          };
        }),
      }));

      onSubmit?.({
        tarih: `${tarih}T${saat}`,
        gruplar,
      });
    },
    [tarih, saat, modeller, validate, onSubmit, initialData]
  );

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title={initialData?.id ? 'Sevkiyatı Düzenle' : 'Yeni Sevkiyat'}
      width="820px"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-ink-muted">
            Toplam: <b className="text-ink">{genelOzet.modelSayisi}</b> model ·{' '}
            <b className="text-ink">{genelOzet.toplamRenk}</b> renk ·{' '}
            <b className="text-primary tabular-nums">{genelOzet.toplamSeri} seri</b>
          </div>
          <div className="flex items-center gap-3 ml-auto">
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

        {/* Model Blokları */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="section-title">Sevkiyat Modelleri</h3>
              <p className="text-xs text-ink-muted">
                Her ürün modeli altına birden fazla renk ekleyip hepsini tek sevkiyat olarak kaydedebilirsiniz
              </p>
            </div>
            {!initialData?.id && (
              <button
                type="button"
                onClick={addModel}
                className="btn btn-sm gap-1.5 shrink-0"
              >
                <PackagePlus className="h-4 w-4" />
                <span>Yeni Model Ekle</span>
              </button>
            )}
          </div>

          <div className="space-y-4">
            {modeller.map((model, mIdx) => {
              const depoError = errors[`depo_${mIdx}`];
              const urunError = errors[`urun_${mIdx}`];
              const urunler = getUrunlerForDepo(model.depoId);
              const renkler = getRenklerForUrun(model.depoId, model.kod);
              const modelToplamSeri = model.renkSatirlari.reduce(
                (acc, r) => acc + (Number(r.gidenSeri) || 0),
                0
              );

              return (
                <div
                  key={mIdx}
                  className="rounded-2xl border border-border bg-surface p-4 space-y-4"
                >
                  {/* Model Kartı Üst Bar: Model No + Toplam Seri + Model Sil */}
                  <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary-soft/50 px-2.5 py-1 rounded-lg">
                        {model.kod ? `Model: ${model.kod}` : `Model #${mIdx + 1}`}
                      </span>
                      {modelToplamSeri > 0 && (
                        <span className="text-xs font-semibold text-ink-muted tabular-nums">
                          ({modelToplamSeri} seri)
                        </span>
                      )}
                    </div>

                    {!initialData?.id && modeller.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeModel(mIdx)}
                        className="btn-ghost btn-sm text-xs text-danger hover:bg-danger-soft gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Modeli Sil</span>
                      </button>
                    )}
                  </div>

                  {/* Depo ve Ürün Seçimi (Model başına 1 kez) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="input-group">
                      <label className="label">Depo *</label>
                      <select
                        value={model.depoId}
                        onChange={(e) => {
                          const depoId = e.target.value;
                          const depo = depoListesi.find((d) => String(d.id) === String(depoId));
                          updateModel(mIdx, {
                            depoId,
                            depoAdi: depo?.ad || '',
                            kod: '',
                            urunAdi: '',
                            renkSatirlari: [yeniRenkSatiri()],
                          });
                        }}
                        className={`inp ${depoError ? 'border-danger' : ''}`}
                      >
                        <option value="">Depo seçiniz...</option>
                        {depoListesi.map((d) => (
                          <option key={d.id} value={String(d.id)}>{d.ad}</option>
                        ))}
                      </select>
                      {depoError && <p className="text-xs text-danger">{depoError}</p>}
                    </div>

                    <div className="input-group">
                      <label className="label">Ürün / Model *</label>
                      <select
                        value={model.kod}
                        onChange={(e) => {
                          const kod = e.target.value;
                          const urun = urunler.find((u) => u.kod === kod);
                          updateModel(mIdx, {
                            kod,
                            urunAdi: urun?.ad || '',
                            renkSatirlari: [yeniRenkSatiri()],
                          });
                        }}
                        className={`inp ${urunError ? 'border-danger' : ''}`}
                        disabled={!model.depoId}
                      >
                        <option value="">
                          {!model.depoId
                            ? 'Önce depo seçiniz...'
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
                  </div>

                  {/* Hızlı Renk Seçim Rozetleri */}
                  {model.kod && renkler.length > 0 && !initialData?.id && (
                    <div className="rounded-xl bg-bg/60 border border-border/60 p-2.5">
                      <p className="text-[11px] font-medium text-ink-muted mb-2">
                        {model.depoAdi} stoktaki renkler (tıklayarak satıra ekleyebilirsiniz):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {renkler.map((r) => {
                          const sw = swatch(r.renk);
                          const zatenEkli = model.renkSatirlari.some(
                            (s) => s.renk.toLowerCase() === r.renk.toLowerCase()
                          );
                          return (
                            <button
                              key={r.renk}
                              type="button"
                              onClick={() => addRenkSatiri(mIdx, r.renk)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-opacity ${
                                zatenEkli ? 'opacity-50' : 'hover:opacity-90'
                              }`}
                              style={{ background: sw.grad, color: sw.fg }}
                            >
                              <span>+ {r.renk}</span>
                              <b className="tabular-nums">({r.mevcutSeri})</b>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Model Altındaki Çoklu Renk Satırları */}
                  <div className="space-y-2.5">
                    {model.renkSatirlari.map((satir, rIdx) => {
                      const renkError = errors[`renk_${mIdx}_${rIdx}`];
                      const miktarError = errors[`miktar_${mIdx}_${rIdx}`];
                      const seciliRenkObj = renkler.find(
                        (r) => r.renk.toLowerCase() === (satir.renk || '').toLowerCase()
                      );
                      const mevcutStok = seciliRenkObj ? seciliRenkObj.mevcutSeri : null;
                      const gidenSeriNum = Number(satir.gidenSeri) || 0;
                      const cuvalIciNum = Number(satir.cuvalIciSeri) || 0;
                      const tahminiCuval =
                        cuvalIciNum > 0 && gidenSeriNum > 0
                          ? Math.floor(gidenSeriNum / cuvalIciNum)
                          : 0;

                      return (
                        <div
                          key={rIdx}
                          className={`rounded-xl border p-3 bg-surface-alt/60 space-y-2.5 ${
                            renkError || miktarError ? 'border-danger' : 'border-border/80'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 flex-1 items-end">
                              {/* Renk */}
                              <div className="input-group">
                                <label className="label">Renk *</label>
                                <select
                                  value={satir.renk}
                                  onChange={(e) =>
                                    updateRenkSatiri(mIdx, rIdx, { renk: e.target.value })
                                  }
                                  className={`inp inp-sm ${renkError ? 'border-danger' : ''}`}
                                  disabled={!model.kod}
                                >
                                  <option value="">
                                    {!model.kod ? 'Önce ürün...' : 'Renk seçiniz...'}
                                  </option>
                                  {renkler.map((r) => (
                                    <option key={r.renk} value={r.renk}>
                                      {r.renk} ({r.mevcutSeri} seri)
                                    </option>
                                  ))}
                                </select>
                                {renkError && <p className="text-xs text-danger">{renkError}</p>}
                              </div>

                              {/* Kaç Seri Gitti */}
                              <div className="input-group">
                                <label className="label">Kaç Seri Gitti *</label>
                                <input
                                  type="number"
                                  min="1"
                                  max={mevcutStok ?? undefined}
                                  placeholder={mevcutStok ? `Maks: ${mevcutStok}` : 'Örn: 100'}
                                  value={satir.gidenSeri}
                                  onChange={(e) =>
                                    updateRenkSatiri(mIdx, rIdx, { gidenSeri: e.target.value })
                                  }
                                  className={`inp inp-sm tabular-nums ${miktarError ? 'border-danger' : ''}`}
                                />
                                {miktarError && <p className="text-xs text-danger">{miktarError}</p>}
                              </div>

                              {/* Çuval İçi Seri */}
                              <div className="input-group">
                                <label className="label">Çuval İçi Seri</label>
                                <input
                                  type="number"
                                  min="1"
                                  placeholder="10"
                                  value={satir.cuvalIciSeri}
                                  onChange={(e) =>
                                    updateRenkSatiri(mIdx, rIdx, { cuvalIciSeri: e.target.value })
                                  }
                                  className="inp inp-sm tabular-nums"
                                />
                              </div>

                              {/* Askılık Gönderildi mi */}
                              <label
                                className={`flex items-center justify-between gap-2 px-3 h-[36px] rounded-lg border cursor-pointer select-none transition-colors ${
                                  satir.askilik
                                    ? 'border-primary bg-primary-soft/40 text-primary font-medium'
                                    : 'border-border bg-surface text-ink-muted hover:border-primary/40'
                                }`}
                              >
                                <span className="text-xs">Askılık?</span>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="checkbox"
                                    checked={!!satir.askilik}
                                    onChange={(e) =>
                                      updateRenkSatiri(mIdx, rIdx, { askilik: e.target.checked })
                                    }
                                    className="h-3.5 w-3.5 rounded border-border text-primary focus:ring-primary"
                                  />
                                  <span className="text-xs font-semibold">
                                    {satir.askilik ? 'Evet' : 'Hayır'}
                                  </span>
                                </div>
                              </label>
                            </div>

                            {!initialData?.id && model.renkSatirlari.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeRenkSatiri(mIdx, rIdx)}
                                className="mt-6 p-1.5 rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors shrink-0"
                                title="Rengi sil"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          {/* Renk Satırı Canlı Özet */}
                          {satir.renk && (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-muted pt-1 border-t border-border/40">
                              <span
                                className="inline-flex items-center px-2 py-0.5 rounded font-medium"
                                style={{
                                  background: swatch(satir.renk).grad,
                                  color: swatch(satir.renk).fg,
                                }}
                              >
                                {satir.renk}
                              </span>
                              <span>·</span>
                              <span className="font-semibold text-primary">
                                {gidenSeriNum} seri gitti
                              </span>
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
                                <b className={satir.askilik ? 'text-primary' : 'text-ink'}>
                                  {satir.askilik ? 'evet' : 'hayır'}
                                </b>
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Model Altı "+ Renk Ekle" Butonu */}
                  {!initialData?.id && (
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => addRenkSatiri(mIdx)}
                        className="btn-ghost btn-sm text-xs gap-1.5 text-primary"
                        disabled={!model.kod}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Bu Modele Renk Ekle</span>
                      </button>
                      <span className="text-xs text-ink-muted">
                        {model.renkSatirlari.length} renk satırı
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {Object.keys(errors).length > 0 && (
          <div className="p-3 rounded-lg bg-danger-soft border border-danger text-danger text-sm" role="alert">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Lütfen zorunlu alanları ve stok limitlerini kontrol edin.</span>
            </div>
          </div>
        )}
      </form>
    </SlideOver>
  );
}
