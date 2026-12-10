import { useMemo, useState, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import { StatCards, STOK_OZET_CARDS } from '../components/ui/StatCards.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { Badge, DepoBadge } from '../components/ui/Badge';
import { Empty } from '../components/ui/Empty.jsx';
import { Donut, Legend } from '../Charts.jsx';
import { swatch } from '../renk.js';
import CuvalSlideOver from '../components/cuval/CuvalSlideOver.jsx';

function StokOzetiSayfa({ kullanici, onCikis, refresh }) {
  const [searchQuery, setSearchQuery] = useState('');
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ yonetici: true, q: searchQuery });
  const [cuvalFormOpen, setCuvalFormOpen] = useState(false);
  const [editingCuval, setEditingCuval] = useState(null);
  const [seciliDepoId, setSeciliDepoId] = useState("");
  const [kapaliUrunler, setKapaliUrunler] = useState({});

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

  // Depo ID -> Depo Adı haritası
  const depoMap = useMemo(() => {
    const map = {};
    (data.stok?.depolar || []).forEach((d) => {
      map[String(d.id)] = d.ad;
    });
    return map;
  }, [data.stok?.depolar]);

  // İstatistik kartları
  const totals = useMemo(() => {
    const t = data.stok?.totals || { cuval: 0, kismi: 0, seri: 0, eksik: 0 };
    const depoSayisi = data.stok?.depolar?.length || 0;
    return {
      toplamSeri: t.seri,
      tamCuval: t.cuval,
      kismiCuval: t.kismi,
      depoSayisi,
    };
  }, [data.stok]);

  const statCards = useMemo(() => STOK_OZET_CARDS.map((card, i) => ({
    ...card,
    value: [totals.toplamSeri, totals.tamCuval, totals.kismiCuval, totals.depoSayisi][i],
  })), [totals]);

  // Renk dağılımı (Donut)
  const segments = useMemo(() => {
    const renkMap = {};
    data.stok?.groups?.forEach((g) => {
      g.renks?.forEach((r) => {
        const k = r.renk.toLowerCase();
        (renkMap[k] ??= { renk: r.renk, seri: 0 }).seri += r.seri;
      });
    });
    return Object.values(renkMap)
      .sort((a, b) => b.seri - a.seri)
      .map((r) => ({ label: r.renk, value: r.seri, color: swatch(r.renk).bg }));
  }, [data.stok?.groups]);

  // Tablo için ürün grupları
  const urunGruplari = useMemo(() => {
    return (data.stok?.groups || []).map((g) => ({
      kod: g.kod,
      ad: g.ad,
      seri: g.seri,
      cuval: g.cuval,
      kismi: g.kismi,
      eksik: g.eksik,
      depoSeri: g.depoSeri,
    }));
  }, [data.stok?.groups]);

  // Depo kartları (groups listesindeki depoSeri haritasından hesaplanır)
  const depoCards = useMemo(() => {
    const groups = data.stok?.groups || [];
    const cuvallar = data.cuvallar || [];
    return (data.stok?.depolar || []).map((d) => {
      const idStr = String(d.id);
      const depoGroups = groups
        .filter((g) => (g.depoSeri?.[idStr] || 0) > 0)
        .map((g) => ({ kod: g.kod, ad: g.ad, seri: g.depoSeri[idStr] }));
      const seri = depoGroups.reduce((s, g) => s + g.seri, 0);
      const depoCuvallar = cuvallar.filter((c) => String(c.depoId) === idStr);
      const cuval = depoCuvallar.filter((c) => !c.kismi).length;
      return {
        id: d.id,
        ad: d.ad,
        sira: d.sira ?? 0,
        seri,
        cuval,
        groups: depoGroups,
      };
    }).sort((a, b) => a.sira - b.sira);
  }, [data.stok?.depolar, data.stok?.groups, data.cuvallar]);

  const handleSilGrup = async (kod) => {
    if (!window.confirm(`"${kod}" ürün grubu ve tüm renkleri silinsin mi? Bu işlem geri alınamaz.`)) return;
    try {
      await run('silGrup', { kod });
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Stok Özeti"
        subtitle="Genel stok durumu, renk dağılımı ve depo bazlı detaylar"
        searchPlaceholder="Ürün kodu, renk veya depo ara..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'Yeni Çuval', onClick: handleNewCuval, variant: 'primary', icon: 'plus', shortcut: 'N C' },
        ]}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* İstatistik Kartları */}
        <StatCards cards={statCards} columns={4} className="mb-6" />

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[minmax(240px,280px)_1fr]">
          {/* Sol: Renk Dağılımı */}
          <section className="card p-4 sm:p-5 min-w-0 overflow-hidden" aria-labelledby="renk-dagilim-title">
            <h2 id="renk-dagilim-title" className="mb-4 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
              Renk Dağılımı
            </h2>
            {segments.length > 0 ? (
              <>
                <div className="flex w-full justify-center items-center overflow-hidden my-1">
                  <Donut segments={segments} center={totals.toplamSeri} sub="seri" />
                </div>
                <Legend segments={segments.slice(0, 8)} total={totals.toplamSeri} />
              </>
            ) : (
              <Empty text="Stokta renk verisi yok" />
            )}
          </section>

          {/* Sağ: Ürün Grupları Tablosu */}
          <section className="card p-0 min-w-0 overflow-hidden" aria-labelledby="urun-gruplari-title">
            <div className="border-b border-border px-5 py-4">
              <h2 id="urun-gruplari-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                Ürün Grupları
              </h2>
            </div>
            <DataTable
              data={urunGruplari}
              columns={[
                { key: 'kod', header: 'Kod', className: 'font-semibold min-w-[72px] sm:min-w-[85px] whitespace-nowrap' },
                { key: 'ad', header: 'Ürün Adı', className: 'min-w-[140px] sm:min-w-[160px]' },
                {
                  key: 'seri',
                  header: 'Seri',
                  className: 'tabular-nums text-right min-w-[58px]',
                  render: (v) => <span className="font-medium">{v}</span>,
                },
                {
                  key: 'cuval',
                  header: 'Çuval',
                  className: 'tabular-nums text-right min-w-[58px]',
                },
                {
                  key: 'kismi',
                  header: 'Kısmi',
                  className: 'tabular-nums text-right min-w-[58px] text-warning',
                  render: (v) => v > 0 ? <span className="font-medium">{v}</span> : '-',
                },
                {
                  key: 'eksik',
                  header: 'Eksik',
                  className: 'tabular-nums text-right min-w-[58px]',
                  render: (v) => v > 0 ? <Badge variant="danger" size="sm">{v}</Badge> : '-',
                },
                {
                  key: 'depoSeri',
                  header: 'Depo Dağılımı',
                  className: 'min-w-[185px]',
                  render: (_, row) => (
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(row.depoSeri || {}).map(([depoId, seri]) => (
                        <DepoBadge key={depoId} depoAdi={`${depoMap[depoId] || depoId}: ${seri}`} />
                      ))}
                    </div>
                  ),
                },
              ]}
              pageSize={10}
              sortable
              filterable
              striped
              hoverable
              emptyMessage="Stokta ürün grubu yok"
            />
          </section>
        </div>

        {/* Depo Kartları (Eşit Aralıklı & Tıklanabilir) */}
        <section className="mt-6 card p-5" aria-labelledby="depo-kartlari-title">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 id="depo-kartlari-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                Depo Bazlı Stok
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Detaylarını filtrelemek için bir depo kartına tıklayın
              </p>
            </div>
            {seciliDepoId && (
              <button
                type="button"
                onClick={() => setSeciliDepoId("")}
                className="btn-ghost btn-sm text-xs"
              >
                Tüm Depoları Göster ({depoMap[seciliDepoId]})
              </button>
            )}
          </div>
          {depoCards.length > 0 ? (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {depoCards.map((depo) => {
                const idStr = String(depo.id);
                const secili = seciliDepoId === idStr;
                return (
                  <button
                    type="button"
                    key={depo.id}
                    onClick={() => setSeciliDepoId(secili ? "" : idStr)}
                    className={`card-hover p-4 border rounded-xl text-left transition-all flex flex-col justify-between ${
                      secili
                        ? "border-primary ring-1 ring-primary bg-primary-soft/20"
                        : "border-border bg-surface hover:border-primary/50"
                    }`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <h3 className="font-semibold text-ink truncate">{depo.ad}</h3>
                        <span className="shrink-0 whitespace-nowrap">
                          <Badge variant={secili ? "primary" : "outline-primary"} size="sm">
                            {depo.seri} seri
                          </Badge>
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4 mb-3 text-sm border-y border-border/60 py-2.5">
                        <div className="flex items-center justify-between flex-1">
                          <span className="text-ink-muted">Tam Çuval</span>
                          <span className="font-semibold tabular-nums text-ink">{depo.cuval}</span>
                        </div>
                        <span className="text-border">|</span>
                        <div className="flex items-center justify-between flex-1">
                          <span className="text-ink-muted">Gruplar</span>
                          <span className="font-semibold tabular-nums text-ink">{depo.groups.length}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {depo.groups.slice(0, 5).map((g) => (
                        <Badge key={g.kod} variant="neutral" size="sm" className="bg-primary-soft/30 text-primary">
                          {g.kod} ({g.seri})
                        </Badge>
                      ))}
                      {depo.groups.length > 5 && (
                        <Badge variant="outline" size="sm">+{depo.groups.length - 5} daha</Badge>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <Empty text="Depo verisi bulunamadı" />
          )}
        </section>

        {/* Ürün Detayı (Depo & Renk Bazlı — Akordeon Panel) */}
        {(() => {
          const filtreliGruplar = (data.stok?.groups || []).filter((g) => {
            if (!seciliDepoId) return true;
            return Number(g.depoSeri?.[seciliDepoId] || 0) > 0;
          });
          const tumuKapali = filtreliGruplar.length > 0 && filtreliGruplar.every((g) => kapaliUrunler[g.kod]);

          return (
            <section className="mt-6 card p-0 min-w-0 max-w-full overflow-hidden" aria-labelledby="urun-detay-title">
              <div className="border-b border-border px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="urun-detay-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                    Ürün Detayı (Depo & Renk Bazlı) — {seciliDepoId ? depoMap[seciliDepoId] : "Tüm Depolar"} ({filtreliGruplar.length} model)
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Model başlığına tıklayarak depo ve renk kırılımlarını açıp kapatabilirsiniz
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {filtreliGruplar.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (tumuKapali) setKapaliUrunler({});
                        else {
                          const next = {};
                          filtreliGruplar.forEach((g) => { next[g.kod] = true; });
                          setKapaliUrunler(next);
                        }
                      }}
                      className="btn-ghost btn-sm text-xs"
                    >
                      {tumuKapali ? "Tümünü Aç" : "Tümünü Daralt"}
                    </button>
                  )}
                  {seciliDepoId && (
                    <button
                      type="button"
                      onClick={() => setSeciliDepoId("")}
                      className="btn-ghost btn-sm text-xs"
                    >
                      Filtreyi Temizle
                    </button>
                  )}
                </div>
              </div>

              {filtreliGruplar.length > 0 ? (
                <div className="divide-y divide-border">
                  {filtreliGruplar.map((g) => {
                    const kapali = !!kapaliUrunler[g.kod];
                    const gosterilenSeri = seciliDepoId ? Number(g.depoSeri?.[seciliDepoId] || 0) : g.seri;
                    const depoEntries = Object.entries(g.depoSeri || {}).filter(
                      ([dId, seri]) => (!seciliDepoId || dId === seciliDepoId) && Number(seri) > 0
                    );

                    return (
                      <div key={g.kod} className="transition-colors">
                        {/* Üst Satır (Model Başlığı — Akordeon) */}
                        <button
                          type="button"
                          onClick={() => setKapaliUrunler((p) => ({ ...p, [g.kod]: !p[g.kod] }))}
                          className="w-full px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface/40 hover:bg-surface/80 transition-colors text-left"
                          aria-expanded={!kapali}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                            <svg
                              className={`h-4 w-4 text-ink-muted shrink-0 transition-transform duration-200 ${kapali ? "-rotate-90" : ""}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                            <span className="font-mono text-sm font-bold text-primary bg-primary-soft/50 px-2 py-0.5 rounded-md">
                              {g.kod}
                            </span>
                            <span className="font-semibold text-sm sm:text-base text-ink">{g.ad}</span>
                          </div>

                          <div className="flex items-center gap-2 pl-6 sm:pl-0 flex-wrap shrink-0">
                            <span className="text-sm font-bold text-primary tabular-nums">{gosterilenSeri} seri</span>
                            {!seciliDepoId && <Badge variant="neutral" size="sm">{g.cuval} çuval</Badge>}
                            {!seciliDepoId && g.kismi > 0 && <Badge variant="warning" size="sm">{g.kismi} kısmi</Badge>}
                            {!seciliDepoId && g.eksik > 0 && <Badge variant="danger" size="sm">{g.eksik} eksik</Badge>}
                          </div>
                        </button>

                        {/* Alt Kırılım (Depo & Renk Satırları — mevcut renk stillerine dokunmadan) */}
                        {!kapali && (
                          <div className="bg-bg/30 px-4 sm:px-5 py-3 pl-8 sm:pl-12 space-y-3">
                            {depoEntries.map(([depoId, toplamSeri]) => {
                              const renklerBuDepoda = (g.renks || []).filter((r) => (r.depoSeri?.[depoId] || 0) > 0);
                              return (
                                <div key={depoId} className="pb-2.5 last:pb-0 border-b last:border-b-0 border-border/40">
                                  <div className="flex items-center justify-between gap-2 mb-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-ink-subtle select-none">└</span>
                                      <DepoBadge depoAdi={depoMap[depoId] || `Depo #${depoId}`} />
                                    </div>
                                    <span className="font-semibold text-sm tabular-nums text-primary">{toplamSeri} seri</span>
                                  </div>
                                  <div className="ml-5 flex flex-wrap gap-1.5">
                                    {renklerBuDepoda.map((r) => {
                                      const sw = swatch(r.renk);
                                      return (
                                        <span
                                          key={r.renk}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium"
                                          style={{ background: sw.grad, color: sw.fg }}
                                        >
                                          {r.renk} <b>{r.depoSeri[depoId]}</b>
                                        </span>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10">
                  <Empty text="Seçili depoda ürün detayı bulunamadı" />
                </div>
              )}
            </section>
          );
        })()}

        {/* Çuval Form SlideOver */}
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

export default StokOzetiSayfa;
