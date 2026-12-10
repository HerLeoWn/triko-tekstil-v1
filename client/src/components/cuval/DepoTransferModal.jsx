import { useState, useMemo, useEffect, useRef } from 'react';
import { ArrowRightLeft, X, Plus, Trash2 } from 'lucide-react';

const bosSatir = () => ({
  id: Math.random().toString(36).slice(2, 9),
  kod: '',
  mod: 'cuval',
  secim: '',
  miktar: '1',
});

export default function DepoTransferModal({ isOpen, onClose, depolar = [], cuvallar = [], onTransfer }) {
  const [kaynakDepoId, setKaynakDepoId] = useState('');
  const [hedefDepoId, setHedefDepoId] = useState('');
  const [satirlar, setSatirlar] = useState([bosSatir()]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const acildiRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      acildiRef.current = false;
      return;
    }
    if (!acildiRef.current && depolar.length >= 2) {
      acildiRef.current = true;
      setKaynakDepoId(String(depolar[0].id));
      setHedefDepoId(String(depolar[1].id));
      setSatirlar([bosSatir()]);
    }
  }, [isOpen, depolar]);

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
            kompozisyonlar: {},
            renkler: {},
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6 backdrop-blur-xs">
      <div className="w-full max-w-full max-h-[90dvh] flex flex-col rounded-2xl border border-border bg-surface shadow-2xl">
        {/* Başlık */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary shrink-0">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">Depolar Arası Çoklu Transfer</h2>
              <p className="text-xs text-ink-muted mt-0.5">Birden fazla model ve karma renkli çuvalı tek seferde aktarın</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-ink-muted hover:bg-surface-alt hover:text-ink transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-5">
            {/* Kaynak ve Hedef Depo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-bg border border-border">
              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">Çıkış Deposu (Kaynak)</label>
                <select
                  value={kaynakDepoId}
                  onChange={(e) => {
                    setKaynakDepoId(e.target.value);
                    setSatirlar([bosSatir()]);
                  }}
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink"
                  required
                >
                  {depolar.map((d) => (
                    <option key={d.id} value={d.id}>{d.ad}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">Varış Deposu (Hedef)</label>
                <select
                  value={hedefDepoId}
                  onChange={(e) => setHedefDepoId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink"
                  required
                >
                  {depolar.filter((d) => String(d.id) !== String(kaynakDepoId)).map((d) => (
                    <option key={d.id} value={d.id}>{d.ad}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Transfer Kalemleri Listesi */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Gönderilecek Modeller / Çuvallar ({satirlar.length} kalem)
                </span>
                <button
                  type="button"
                  onClick={satirEkle}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary-soft px-3.5 py-2 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Model Ekle
                </button>
              </div>

              {satirlar.map((satir, idx) => {
                const urun = satir.kod ? kaynakMap[satir.kod.toUpperCase()] : null;
                const kompList = urun ? Object.values(urun.kompozisyonlar) : [];
                const renkList = urun ? Object.values(urun.renkler) : [];

                return (
                  <div key={satir.id} className="rounded-xl border border-border bg-bg/60 p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-border/60">
                      <span className="text-xs font-semibold text-primary">#{idx + 1}. Kalem</span>
                      {satirlar.length > 1 && (
                        <button
                          type="button"
                          onClick={() => satirSil(satir.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-danger hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Kalemi Kaldır
                        </button>
                      )}
                    </div>

                    {/* 1. Satır: Ürün Kodu + Transfer Şekli */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-ink-muted mb-1.5">Ürün Kodu</label>
                        <select
                          value={satir.kod}
                          onChange={(e) => guncelleSatir(satir.id, { kod: e.target.value, secim: '' })}
                          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink"
                          required
                        >
                          <option value="">Model seçin...</option>
                          {kaynakStok.map((u) => (
                            <option key={u.kod} value={u.kod}>
                              {u.kod} — {u.cuval} çuval ({u.seri} seri)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-ink-muted mb-1.5">Transfer Şekli</label>
                        <select
                          value={satir.mod}
                          onChange={(e) => guncelleSatir(satir.id, { mod: e.target.value, secim: '' })}
                          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink"
                        >
                          <option value="cuval">Çuval Aktar (Tam veya Karma)</option>
                          <option value="seri">Seri Bölerek Aktar</option>
                        </select>
                      </div>
                    </div>

                    {/* 2. Satır: Çuval İçeriği / Renk (geniş) + Miktar */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                      <div className="sm:col-span-8">
                        <label className="block text-xs font-medium text-ink-muted mb-1.5">
                          {satir.mod === 'cuval' ? 'Çuval İçeriği / Renk Dağılımı' : 'Bölünecek Renk'}
                        </label>
                        {satir.mod === 'cuval' ? (
                          <select
                            value={satir.secim}
                            onChange={(e) => guncelleSatir(satir.id, { secim: e.target.value })}
                            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink"
                          >
                            <option value="">Tüm Çuvallar ({urun ? urun.cuval : 0} çuval)</option>
                            {kompList.map((k) => (
                              <option key={k.imza} value={k.imza}>
                                {k.karma ? '[Karma] ' : ''}{k.imza} — {k.cuval} çuval ({k.seri} seri)
                              </option>
                            ))}
                          </select>
                        ) : (
                          <select
                            value={satir.secim}
                            onChange={(e) => guncelleSatir(satir.id, { secim: e.target.value })}
                            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink"
                            required
                          >
                            <option value="">Renk seçin...</option>
                            {renkList.map((r) => (
                              <option key={r.renk} value={r.renk}>
                                {r.renk} (Mevcut: {r.seri} seri)
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-xs font-medium text-ink-muted mb-1.5">
                          {satir.mod === 'cuval' ? 'Çuval Adedi' : 'Seri Sayısı'}
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={satir.miktar}
                          onChange={(e) => guncelleSatir(satir.id, { miktar: e.target.value })}
                          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-right text-sm font-semibold text-ink tabular-nums"
                          required
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Alt Butonlar */}
          <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4 shrink-0 bg-surface">
            <button type="button" onClick={onClose} className="btn-ghost btn-sm px-4">Vazgeç</button>
            <button
              type="submit"
              disabled={yukleniyor || gecerliKalemler.length === 0 || depolar.length < 2}
              className="btn-primary btn-sm px-5"
            >
              {yukleniyor ? 'Aktarılıyor...' : `Transferi Tamamla (${gecerliKalemler.length} Kalem)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
