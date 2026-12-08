import { useState, useMemo, useEffect } from 'react';
import { ArrowRightLeft, X } from 'lucide-react';

export default function DepoTransferModal({ isOpen, onClose, depolar = [], cuvallar = [], onTransfer }) {
  const [kaynakDepoId, setKaynakDepoId] = useState('');
  const [hedefDepoId, setHedefDepoId] = useState('');
  const [kod, setKod] = useState('');
  const [renk, setRenk] = useState('');
  const [mod, setMod] = useState('cuval');
  const [miktar, setMiktar] = useState('1');
  const [yukleniyor, setYukleniyor] = useState(false);

  useEffect(() => {
    if (isOpen && depolar.length >= 2) {
      setKaynakDepoId(String(depolar[0].id));
      setHedefDepoId(String(depolar[1].id));
      setKod('');
      setRenk('');
      setMod('cuval');
      setMiktar('1');
    }
  }, [isOpen, depolar]);

  // Kaynak depodaki mevcut ürün kodları
  const kaynakKodlar = useMemo(() => {
    const map = {};
    cuvallar
      .filter((c) => String(c.depoId) === String(kaynakDepoId))
      .forEach((c) => {
        const k = c.kod.toUpperCase();
        if (!map[k]) map[k] = { kod: c.kod, ad: c.ad, seri: 0, cuval: 0 };
        map[k].seri += c.seri || 0;
        map[k].cuval += 1;
      });
    return Object.values(map).sort((a, b) => a.kod.localeCompare(b.kod, 'tr', { numeric: true }));
  }, [cuvallar, kaynakDepoId]);

  // Seçilen ürünün kaynak depodaki renk dağılımı
  const renkSecenekleri = useMemo(() => {
    if (!kod) return [];
    const map = {};
    cuvallar
      .filter((c) => String(c.depoId) === String(kaynakDepoId) && c.kod.toLowerCase() === kod.toLowerCase())
      .forEach((c) => {
        (c.parcalar || []).forEach((p) => {
          if (!map[p.renk]) map[p.renk] = { renk: p.renk, seri: 0, cuval: 0 };
          map[p.renk].seri += p.seri || 0;
          map[p.renk].cuval += 1;
        });
      });
    return Object.values(map).sort((a, b) => b.seri - a.seri);
  }, [cuvallar, kaynakDepoId, kod]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!kaynakDepoId || !hedefDepoId || !kod || !(Number(miktar) > 0)) return;
    setYukleniyor(true);
    try {
      await onTransfer({
        kaynakDepoId: Number(kaynakDepoId),
        hedefDepoId: Number(hedefDepoId),
        kod,
        renk,
        mod,
        miktar: Number(miktar),
      });
      onClose();
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">Depolar Arası Transfer</h2>
              <p className="text-xs text-ink-muted">Dış sevkiyata işlemeden depolar arası stok kaydırın</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-alt hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Çıkış Deposu (Kaynak)</label>
              <select
                value={kaynakDepoId}
                onChange={(e) => { setKaynakDepoId(e.target.value); setKod(''); setRenk(''); }}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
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
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
                required
              >
                {depolar.filter((d) => String(d.id) !== String(kaynakDepoId)).map((d) => (
                  <option key={d.id} value={d.id}>{d.ad}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">Ürün Kodu</label>
            <select
              value={kod}
              onChange={(e) => { setKod(e.target.value); setRenk(''); }}
              className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
              required
            >
              <option value="">Ürün seçin...</option>
              {kaynakKodlar.map((u) => (
                <option key={u.kod} value={u.kod}>
                  {u.kod} {u.ad ? `- ${u.ad}` : ''} ({u.cuval} çuval · {u.seri} seri)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">Transfer Şekli</label>
              <select
                value={mod}
                onChange={(e) => setMod(e.target.value)}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
              >
                <option value="cuval">Tam Çuval Aktar</option>
                <option value="seri">Seri Bazlı Aktar</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Renk {mod === 'cuval' ? '(Opsiyonel)' : '(Zorunlu)'}
              </label>
              <select
                value={renk}
                onChange={(e) => setRenk(e.target.value)}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink"
                required={mod === 'seri'}
              >
                <option value="">{mod === 'cuval' ? 'Tüm Renkler / Karışık' : 'Renk seçin...'}</option>
                {renkSecenekleri.map((r) => (
                  <option key={r.renk} value={r.renk}>
                    {r.renk} ({r.cuval} çuval · {r.seri} seri)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">
              Aktarılacak {mod === 'cuval' ? 'Çuval Adedi' : 'Seri Sayısı'}
            </label>
            <input
              type="number"
              min="1"
              value={miktar}
              onChange={(e) => setMiktar(e.target.value)}
              className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm text-ink tabular-nums"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button type="button" onClick={onClose} className="btn-ghost btn-sm">Vazgeç</button>
            <button
              type="submit"
              disabled={yukleniyor || !kod || depolar.length < 2}
              className="btn-primary btn-sm px-4"
            >
              {yukleniyor ? 'Aktarılıyor...' : 'Transferi Tamamla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
