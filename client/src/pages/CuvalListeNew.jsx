import { useMemo, useState, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import { Badge, DepoBadge } from '../components/ui/Badge';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';
import CuvalSlideOver from '../components/cuval/CuvalSlideOver.jsx';
import DepoTransferModal from '../components/cuval/DepoTransferModal.jsx';

function CuvalListeSayfa({ kullanici, onCikis, refresh }) {
  const [searchQuery, setSearchQuery] = useState('');
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ yonetici: true, q: searchQuery });
  const [expandedDepo, setExpandedDepo] = useState(null);
  const [expandedGrup, setExpandedGrup] = useState(null);
  const [cuvalFormOpen, setCuvalFormOpen] = useState(false);
  const [editingCuval, setEditingCuval] = useState(null);
  const [transferOpen, setTransferOpen] = useState(false);

  const handleNewCuval = useCallback(() => {
    setEditingCuval(null);
    setCuvalFormOpen(true);
  }, []);

  const handleCuvalSubmit = useCallback(async (payload, id) => {
    try {
      if (id) {
        await run('guncelleCuval', { ...payload[0], id });
      } else {
        await run('ekleCuval', { items: payload });
      }
      setCuvalFormOpen(false);
      setEditingCuval(null);
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  }, [run]);

  // Depo kartları ve her deponun içindeki ürün gruplarını gerçek veriden hesapla
  const depoCards = useMemo(() => {
    const depolar = data.stok?.depolar || [];
    const cuvallar = data.cuvallar || [];
    const stokGroups = data.stok?.groups || [];

    return depolar.map((d) => {
      const idStr = String(d.id);
      const depoCuvallar = cuvallar.filter((c) => String(c.depoId) === idStr);
      const grupMap = {};

      // Önce çuvallardan tam/kısmi/eksik ve renk detaylarını topla
      for (const c of depoCuvallar) {
        const key = c.kod.toLowerCase();
        if (!grupMap[key]) {
          grupMap[key] = { kod: c.kod, ad: c.ad, seri: 0, cuval: 0, kismi: 0, eksik: 0, renkler: {} };
        }
        const g = grupMap[key];
        g.seri += c.seri || 0;
        if (c.kismi) g.kismi += 1;
        else g.cuval += 1;
        g.eksik += c.eksik || 0;
        for (const p of (c.parcalar || [])) {
          g.renkler[p.renk] = (g.renkler[p.renk] || 0) + (p.seri || 0);
        }
      }

      // Eğer cuvallar henüz gelmediyse stok.groups üzerinden yedek hesapla
      if (depoCuvallar.length === 0) {
        for (const sg of stokGroups) {
          const seri = sg.depoSeri?.[idStr] || 0;
          if (seri > 0) {
            const renkler = {};
            (sg.renks || []).forEach((r) => {
              if ((r.depoSeri?.[idStr] || 0) > 0) renkler[r.renk] = r.depoSeri[idStr];
            });
            grupMap[sg.kod.toLowerCase()] = {
              kod: sg.kod, ad: sg.ad, seri, cuval: 0, kismi: 0, eksik: 0, renkler,
            };
          }
        }
      }

      const groups = Object.values(grupMap).sort((a, b) => a.kod.localeCompare(b.kod, 'tr', { numeric: true }));
      const seri = groups.reduce((s, g) => s + g.seri, 0);
      const cuval = groups.reduce((s, g) => s + g.cuval, 0);
      const kismi = groups.reduce((s, g) => s + g.kismi, 0);

      return {
        id: d.id,
        ad: d.ad,
        sira: d.sira ?? 0,
        seri,
        cuval,
        kismi,
        groups,
      };
    }).sort((a, b) => a.sira - b.sira);
  }, [data.stok?.depolar, data.stok?.groups, data.cuvallar]);

  const handleToggleDepo = (depoId) => {
    setExpandedDepo(prev => prev === depoId ? null : depoId);
  };

  const handleSilGrup = async (kod, depoId) => {
    if (!window.confirm(`"${kod}" ürün grubu ve tüm renkleri silinsin mi? Bu işlem geri alınamaz.`)) return;
    try {
      await run('silGrup', { kod, depoId });
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  };

  const handleSilRenk = async (kod, renk, depoId, seri) => {
    if (!window.confirm(`"${kod}" ürününün "${renk}" (${seri} seri) çuvalları silinsin mi? Bu işlem geri alınamaz.`)) return;
    try {
      const eslesenCuvallar = (data.cuvallar || []).filter((c) => {
        if (String(c.depoId) !== String(depoId)) return false;
        if (c.kod.toLowerCase() !== kod.toLowerCase()) return false;
        return (c.parcalar || []).some((p) => p.renk.toLowerCase() === renk.toLowerCase());
      });

      if (eslesenCuvallar.length === 0) {
        alert("Bu renge ait silinecek aktif çuval kaydı bulunamadı.");
        return;
      }

      for (const c of eslesenCuvallar) {
        await run('silCuval', { id: c.id });
      }
      if (window.trikoToast) window.trikoToast(`${kod} · ${renk} çuvalları silindi`);
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, "Uyarı") : alert)(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Çuvallar"
        subtitle="Depo bazlı çuval listesi ve stok detayları"
        searchPlaceholder="Depo, ürün kodu veya renk ara..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'Depo Transfer', onClick: () => setTransferOpen(true), variant: 'secondary', icon: 'truck' },
          { label: 'Yeni Çuval', onClick: handleNewCuval, variant: 'primary', icon: 'plus', shortcut: 'N C' },
        ]}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {depoCards.length > 0 ? (
          <div className="space-y-4">
            {depoCards.map((depo) => (
              <section key={depo.id} className="card overflow-hidden" aria-labelledby={`depo-${depo.id}-title`}>
                <button
                  onClick={() => handleToggleDepo(depo.id)}
                  className="w-full p-4 sm:p-5 flex flex-col gap-3 hover:bg-surface/50 transition-colors text-left focus-ring"
                  aria-expanded={expandedDepo === depo.id}
                  aria-controls={`depo-${depo.id}-content`}
                >
                  <div className="flex items-center justify-between gap-3 w-full">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-primary-soft text-primary shrink-0">
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                      </div>
                      <h2 id={`depo-${depo.id}-title`} className="font-semibold text-base text-ink leading-snug break-words">{depo.ad}</h2>
                    </div>
                    <svg
                      className={`h-5 w-5 text-ink-muted shrink-0 transition-transform ${expandedDepo === depo.id ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-14 text-xs sm:text-sm text-ink-muted">
                    <Badge variant="outline-primary" size="sm">{depo.seri} seri</Badge>
                    <Badge variant="outline" size="sm">{depo.cuval} çuval</Badge>
                    <DepoBadge depoAdi={`${depo.groups.length} grup`} />
                    {depo.kismi > 0 && <Badge variant="outline-warning" size="sm">{depo.kismi} kısmi</Badge>}
                    <span className="text-[11px] opacity-60 ml-auto">Sıra: {depo.sira}</span>
                  </div>
                </button>

                <div
                  id={`depo-${depo.id}-content`}
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedDepo === depo.id ? 'max-h-none opacity-100' : 'max-h-0 opacity-0'}`}
                >
                  <div className="border-t border-border p-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <p className="text-[11px] text-ink-muted">Gruplar</p>
                        <p className="font-semibold text-ink tabular-nums">{depo.groups.length}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <p className="text-[11px] text-ink-muted">Toplam Seri</p>
                        <p className="font-semibold text-ink tabular-nums">{depo.seri}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <p className="text-[11px] text-ink-muted">Tam Çuval</p>
                        <p className="font-semibold text-ink tabular-nums">{depo.cuval}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-surface border border-border">
                        <p className="text-[11px] text-ink-muted">Kısmi Seri</p>
                        <p className="font-semibold text-warning tabular-nums">{depo.kismi}</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm" role="table">
                        <thead>
                          <tr className="border-b border-border text-left text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                            <th className="pb-2.5 px-1.5 w-16">Kod</th>
                            <th className="pb-2.5 px-1.5">Ürün Adı</th>
                            <th className="pb-2.5 px-1.5 text-right w-14">Seri</th>
                            <th className="pb-2.5 px-1.5 text-right w-14">Çuval</th>
                            <th className="pb-2.5 px-1.5 text-right w-14 text-warning">Kısmi</th>
                            <th className="pb-2.5 px-1.5 text-right w-14">Eksik</th>
                            <th className="pb-2.5 px-1.5">Renkler</th>
                            <th className="pb-2.5 px-1.5 text-right w-24">İşlem</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {depo.groups.map((g) => {
                            const grupKey = `${depo.id}-${g.kod.toLowerCase()}`;
                            const acikMi = expandedGrup === grupKey;
                            const grupCuvallar = acikMi
                              ? (data.cuvallar || []).filter(
                                  (c) => String(c.depoId) === String(depo.id) && c.kod.toLowerCase() === g.kod.toLowerCase()
                                )
                              : [];

                            return (
                              <>
                                <tr
                                  key={g.kod}
                                  onClick={() => setExpandedGrup(acikMi ? null : grupKey)}
                                  className="hover:bg-surface/50 transition-colors cursor-pointer"
                                >
                              <td className="py-2.5 px-1.5 font-semibold text-ink whitespace-nowrap">{g.kod}</td>
                              <td className="py-2.5 px-1.5 text-ink max-w-[170px] truncate" title={g.ad}>{g.ad}</td>
                              <td className="py-2.5 px-1.5 text-right tabular-nums font-medium text-ink whitespace-nowrap">{g.seri}</td>
                              <td className="py-2.5 px-1.5 text-right tabular-nums text-ink whitespace-nowrap">{g.cuval}</td>
                              <td className="py-2.5 px-1.5 text-right tabular-nums text-warning font-medium whitespace-nowrap">{g.kismi > 0 ? g.kismi : '-'}</td>
                              <td className="py-2.5 px-1.5 text-right tabular-nums whitespace-nowrap">
                                {g.eksik > 0 ? <Badge variant="danger" size="sm">{g.eksik}</Badge> : '-'}
                              </td>
                              <td className="py-2.5 px-1.5">
                                <div className="flex flex-wrap gap-1">
                                  {Object.entries(g.renkler || {}).map(([renk, seri]) => {
                                    const sw = swatch(renk);
                                    return (
                                      <span
                                        key={renk}
                                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg text-xs font-medium"
                                        style={{ background: sw.grad, color: sw.fg }}
                                      >
                                        <span>{renk} <b>{seri}</b></span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleSilRenk(g.kod, renk, depo.id, seri);
                                          }}
                                          title={`${renk} rengini sil`}
                                          aria-label={`${g.kod} ${renk} rengini sil`}
                                          className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-black/20 transition-colors font-bold leading-none"
                                        >
                                          ×
                                        </button>
                                      </span>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="py-2.5 px-1.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedGrup(acikMi ? null : grupKey);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:border-primary hover:text-primary transition-colors"
                                >
                                  <span>{acikMi ? 'Kapat' : 'Düzenle'}</span>
                                </button>
                              </td>
                            </tr>

                            {acikMi && (
                              <tr key={`${g.kod}-detay`} className="bg-surface/40">
                                <td colSpan={8} className="p-3 sm:p-4">
                                  <div className="rounded-xl border border-border bg-bg p-3 space-y-2.5">
                                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-border/60">
                                      <span className="text-xs font-semibold text-ink">
                                        {g.kod} — Tekil Çuvallar ({grupCuvallar.length} adet)
                                      </span>
                                      <span className="text-[11px] text-ink-muted">
                                        Düzenlemek istediğiniz çuvalın yanındaki Düzenle butonuna tıklayın
                                      </span>
                                    </div>

                                    {grupCuvallar.length > 0 ? (
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                        {grupCuvallar.map((c, idx) => {
                                          const parcaMetin = (c.parcalar && c.parcalar.length)
                                            ? c.parcalar.map((p) => `${p.renk} ${p.seri}`).join(' + ')
                                            : `${c.renk} ${c.seri}`;
                                          return (
                                            <div
                                              key={c.id}
                                              className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs"
                                            >
                                              <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  <span className="font-semibold text-ink">#{idx + 1}</span>
                                                  <span className="font-medium text-ink truncate">{parcaMetin}</span>
                                                  {c.kismi && (
                                                    <span className="rounded bg-warning/15 px-1.5 py-0.5 text-[10px] font-medium text-warning">
                                                      Kısmi
                                                    </span>
                                                  )}
                                                  {c.eksik > 0 && (
                                                    <span className="rounded bg-danger/15 px-1.5 py-0.5 text-[10px] font-medium text-danger">
                                                      {c.eksik} eksik
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="text-[11px] text-ink-muted mt-0.5">
                                                  {c.seri} / {c.cuvalIci} seri · {c.durum === 'kapali' ? 'Kapalı' : 'Açık'}
                                                </div>
                                              </div>

                                              <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setEditingCuval(c);
                                                    setCuvalFormOpen(true);
                                                  }}
                                                  className="rounded-lg bg-primary-soft px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
                                                >
                                                  Düzenle
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={async () => {
                                                    if (!window.confirm(`#${idx + 1} numaralı (${parcaMetin}) çuval silinsin mi?`)) return;
                                                    try {
                                                      await run('silCuval', { id: c.id });
                                                      if (window.trikoToast) window.trikoToast('Çuval silindi');
                                                    } catch (err) {
                                                      alert(err.message);
                                                    }
                                                  }}
                                                  className="rounded-lg border border-border px-2 py-1.5 text-xs text-danger hover:bg-danger/10 transition-colors"
                                                >
                                                  Sil
                                                </button>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <p className="text-xs text-ink-muted py-2">Bu gruba ait çuval bulunamadı.</p>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                          );
                          })}
                        </tbody>
                      </table>
                      {depo.groups.length === 0 && (
                        <Empty text="Bu depoda ürün grubu yok" className="py-8" />
                      )}
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>
        ) : (
          <Empty text="Depo verisi bulunamadı" className="py-16" />
        )}

        <DepoTransferModal
          isOpen={transferOpen}
          onClose={() => setTransferOpen(false)}
          depolar={data.stok?.depolar || []}
          cuvallar={data.cuvallar || []}
          onTransfer={async (payload) => {
            try {
              await run('transferDepo', payload);
              if (window.trikoToast) window.trikoToast('Depolar arası transfer tamamlandı');
            } catch (e) {
              if (window.trikoToast) window.trikoToast(e.message, 'Uyarı');
              else alert(e.message);
            }
          }}
        />

        <CuvalSlideOver
          isOpen={cuvalFormOpen}
          onClose={() => { setCuvalFormOpen(false); setEditingCuval(null); }}
          onSave={handleCuvalSubmit}
          initialData={editingCuval || {}}
          depolar={data.depolar || []}
          urunler={data.urunler || []}
          gruplar={data.stok?.groups || []}
          renkler={data.stok?.groups?.flatMap(g => g.renks?.map(r => r.renk)) || []}
          loading={false}
          submitting={false}
        />
      </main>
    </div>
  );
}

export default CuvalListeSayfa;
