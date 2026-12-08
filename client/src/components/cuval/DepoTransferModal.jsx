import { useState, useMemo, useEffect } from 'react';
import { ArrowRightLeft, X, Plus, Trash2 } from 'lucide-react';

const bosSatir = () => ({
  id: Math.random().toString(36).slice(2, 9),
  kod: '',
  mod: 'cuval',
  secim: '', // cuval modunda kompozisyon imzasi, seri modunda renk adi
  miktar: '1',
});

export default function DepoTransferModal({ isOpen, onClose, depolar = [], cuvallar = [], onTransfer }) {
  const [kaynakDepoId, setKaynakDepoId] = useState('');
  const [hedefDepoId, setHedefDepoId] = useState('');
  const [satirlar, setSatirlar] = useState([bosSatir()]);
  const [yukleniyor, setYukleniyor] = useState(false);

  useEffect(() => {
    if (isOpen && depolar.length >= 2) {
      setKaynakDepoId(String(depolar[0].id));
      setHedefDepoId(String(depolar[1].id));
      setSatirlar([bosSatir()]);
    }
  }, [isOpen, depolar]);

  // Kaynak depodaki çuvalları ürün ve çuval kompozisyonuna (karma/tek renk) göre analiz et
  const kaynakStok = useMemo(() => {
    const urunMap = {};
    cuvallar
      .filter((c) => String(c.depoId) === String(kaynakDepoId))
      .forEach((c) => {
        const key = c.kod.toUpperCase();
        if (!urunMap[key]) {
          urunMap[key] = {
            kod: c.kod,
            ad: c.ad,
            seri: 0,
            cuval: 0,
            kompozisyonlar: {}, // "Bordo 3 + Vanilya 3": { imza, cuval, seri }
            renkler: {}, // "Bordo": { renk, seri }
          };
        }
        const u = urunMap[key];
        u.seri += c.seri || 0;
        u.cuval += 1;

        const parcalar = (c.parcalar || []).filter((p) => (p.seri || 0) > 0);
        const imza = parcalar.length
          ? parcalar.map((p) => `${p.renk} ${p.seri}`).join(' + ')
          : `${c.renk} ${c.seri || 0}`;

        if (!u.kompozisyonlar[imza]) {
          u.kompozisyonlar[imza] = { imza, cuval: 0, seri: 0, karma: parcalar.length > 1 };
        }
        u.kompozisyonlar[imza].cuval += 1;
        u.kompozisyonlar[imza].seri += c.seri || 0;

        if (parcalar.length) {
          parcalar.forEach((p) => {
            if (!u.renkler[p.renk]) u.renkler[p.renk] = { renk: p.renk, seri: 0 };
            u.renkler[p.renk].seri += p.seri || 0;
          });
        } else if (c.renk) {
          if (!u.renkler[c.renk]) u.renkler[c.renk] = { renk: c.renk, seri: 0 };
          u.renkler[c.renk].seri += c.seri || 0;
        }
      });

    return Object.values(urunMap).sort((a, b) => a.kod.localeCompare(b.kod, 'tr', { numeric: true }));
  }, [cuvallar, kaynakDepoId]);

  const kaynakMap = useMemo(() => {
    const m = {};
    kaynakStok.forEach((u) => { m[u.kod.toUpperCase()] = u; });
    return m;
  }, [kaynakStok]);

  if (!isOpen) return null;

  const guncelleSatir = (id, patch) => {
    setSatirlar((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const satirEkle = () => setSatirlar((prev) => [...prev, bosSatir()]);
  const satirSil = (id) => setSatirlar((prev) => (prev.length > 1 ? prev.filter((s) => s.id !== id) : prev));

  const gecerliKalemler = satirlar.filter((s) => s.kod && Number(s.miktar) > 0 && (s.mod === 'cuval' || s.secim));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!kaynakDepoId || !hedefDepoId || gecerliKalemler.length === 0) return;
    setYukleniyor(true);
    try {
      const kalemler = gecerliKalemler.map((s) => ({
        kod: s.kod,
        mod: s.mod,
        kompozisyon: s.mod === 'cuval' ? s.secim : '',
        renk: s.mod === 'seri' ? s.secim : '',
        miktar: Number(s.miktar),
      }));
      await onTransfer({
        kaynakDepoId: Number(kaynakDepoId),
        hedefDepoId: Number(hedefDepoId),
        kalemler,
      });
      onClose();
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-surface shadow-2xl">
        {/* Başlık */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">Depolar Arası Çoklu Transfer</h2>
              <p className="text-xs text-ink-muted">Birden fazla model ve karma renkli çuvalı tek seferde aktarın</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-alt hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-5 overflow-y-auto space-y-4">
            {/* Kaynak ve Hedef Depo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-bg border border-border">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Çıkış Deposu (Kaynak)</label>
                <select
                  value={kaynakDepoId}
                  onChange={(e) => {
                    setKaynakDepoId(e.target.value);
                    setSatirlar([bosSatir()]);
                  }}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
                  required
                >
                  {depolar.map((d) => (
                    <option key={d.id} value={d.id}>{d.ad}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1">Varış Deposu (Hedef)</label>
                <select
                  value={hedefDepoId}
                  onChange={(e) => setHedefDepoId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
                  required
                >
                  {depolar.filter((d) => String(d.id) !== String(kaynakDepoId)).map((d) => (
                    <option key={d.id} value={d.id}>{d.ad}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Transfer Kalemleri Listesi */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Gönderilecek Modeller / Çuvallar ({satirlar.length} kalem)
                </span>
                <button
                  type="button"
                  onClick={satirEkle}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Model / Satır Ekle
                </button>
              </div>

              {satirlar.map((satir, idx) => {
                const urun = satir.kod ? kaynakMap[satir.kod.toUpperCase()] : null;
                const kompList = urun ? Object.values(urun.kompozisyonlar) : [];
                const renkList = urun ? Object.values(urun.renkler) : [];

                return (
                  <div key={satir.id} className="rounded-xl border border-border bg-bg/70 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-primary">#{idx + 1}. Kalem</span>
                      {satirlar.length > 1 && (
                        <button
                          type="button"
                          onClick={() => satirSil(satir.id)}
                          className="inline-flex items-center gap-1 text-xs text-danger hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Kaldır
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      {/* Ürün Kodu */}
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-medium text-ink-muted mb-1">Ürün Kodu</label>
                        <select
                          value={satir.kod}
                          onChange={(e) => guncelleSatir(satir.id, { kod: e.target.value, secim: '' })}
                          className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-ink"
                          required
                        >
                          <option value="">Model seçin...</option>
                          {kaynakStok.map((u) => (
                            <option key={u.kod} value={u.kod}>
                              {u.kod} ({u.cuval} çuval · {u.seri} seri)
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Transfer Şekli */}
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-medium text-ink-muted mb-1">Şekli</label>
                        <select
                          value={satir.mod}
                          onChange={(e) => guncelleSatir(satir.id, { mod: e.target.value, secim: '' })}
                          className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-ink"
                        >
                          <option value="cuval">Çuval (Tam/Karma)</option>
                          <option value="seri">Seri Böl</option>
                        </select>
                      </div>

                      {/* Çuval İçeriği (Karma dahil) veya Renk */}
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-medium text-ink-muted mb-1">
                          {satir.mod === 'cuval' ? 'Çuval İçeriği / Renk' : 'Bölünecek Renk'}
                        </label>
                        {satir.mod === 'cuval' ? (
                          <select
                            value={satir.secim}
                            onChange={(e) => guncelleSatir(satir.id, { secim: e.target.value })}
                            className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-ink"
                          >
                            <option value="">Tümü / Sıradan ({urun ? urun.cuval : 0} çuval)</option>
                            {kompList.map((k) => (
                              <option key={k.imza} value={k.imza}>
                                {k.karma ? '[Karma] ' : ''}{k.imza} ({k.cuval} çuval)
                              </option>
                            ))}
                          </select>
                        ) : (
                          <select
                            value={satir.secim}
                            onChange={(e) => guncelleSatir(satir.id, { secim: e.target.value })}
                            className="w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-sm text-ink"
                            required
                          >
                            <option value="">Renk seçin...</option>
                            {renkList.map((r) => (
                              <option key={r.renk} value={r.renk}>
                                {r.renk} ({r.seri} seri)
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>

                    {/* Miktar */}
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-ink-muted">
                        Aktarılacak {satir.mod === 'cuval' ? 'Çuval Adedi' : 'Seri Sayısı'}:
                      </span>
                      <input
                        type="number"
                        min="1"
                        value={satir.miktar}
                        onChange={(e) => guncelleSatir(satir.id, { miktar: e.target.value })}
                        className="w-28 rounded-lg border border-border bg-surface px-3 py-1.5 text-right text-sm font-semibold text-ink tabular-nums"
                        required
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Alt Butonlar */}
          <div className="flex items-center justify-between gap-2 border-t border-border px-5 py-4 shrink-0 bg-surface">
            <button
              type="button"
              onClick={satirEkle}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <Plus className="h-4 w-4" />
              Yeni Model Ekle
            </button>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="btn-ghost btn-sm">Vazgeç</button>
              <button
                type="submit"
                disabled={yukleniyor || gecerliKalemler.length === 0 || depolar.length < 2}
                className="btn-primary btn-sm px-4"
              >
                {yukleniyor ? 'Aktarılıyor...' : `Transferi Tamamla (${gecerliKalemler.length} Kalem)`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
