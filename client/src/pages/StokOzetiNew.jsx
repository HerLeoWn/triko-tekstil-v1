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

        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[280px_1fr]">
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
                { key: 'kod', header: 'Kod', className: 'font-semibold min-w-[120px]' },
                { key: 'ad', header: 'Ürün Adı', className: 'min-w-[200px]' },
                {
                  key: 'seri',
                  header: 'Seri',
                  className: 'tabular-nums text-right min-w-[80px]',
                  render: (v) => <span className="font-medium">{v}</span>,
                },
                {
                  key: 'cuval',
                  header: 'Çuval',
                  className: 'tabular-nums text-right min-w-[80px]',
                },
                {
                  key: 'kismi',
                  header: 'Kısmi',
                  className: 'tabular-nums text-right min-w-[80px] text-warning',
                  render: (v) => v > 0 ? <span className="font-medium">{v}</span> : '-',
                },
                {
                  key: 'eksik',
                  header: 'Eksik',
                  className: 'tabular-nums text-right min-w-[80px]',
                  render: (v) => v > 0 ? <Badge variant="danger" size="sm">{v}</Badge> : '-',
                },
                {
                  key: 'depoSeri',
                  header: 'Depo Dağılımı',
                  className: 'min-w-[200px]',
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

        {/* Depo Kartları */}
        <section className="mt-6 card p-5" aria-labelledby="depo-kartlari-title">
          <h2 id="depo-kartlari-title" className="mb-4 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
            Depo Bazlı Stok
          </h2>
          {depoCards.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {depoCards.map((depo) => (
                <article key={depo.id} className="card-hover p-4 border border-border rounded-xl bg-surface">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="font-semibold text-ink truncate">{depo.ad}</h3>
                    <Badge variant="outline-primary" size="sm">{depo.seri} seri</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
                    <div>
                      <p className="text-ink-muted">Tam Çuval</p>
                      <p className="font-medium tabular-nums text-ink">{depo.cuval}</p>
                    </div>
                    <div>
                      <p className="text-ink-muted">Gruplar</p>
                      <p className="font-medium tabular-nums text-ink">{depo.groups.length}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {depo.groups.slice(0, 5).map((g) => (
                      <Badge key={g.kod} variant="neutral" size="sm" className="bg-primary-soft/30 text-primary">
                        {g.kod} ({g.seri})
                      </Badge>
                    ))}
                    {depo.groups.length > 5 && (
                      <Badge variant="outline" size="sm">+{depo.groups.length - 5} daha</Badge>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty text="Depo verisi bulunamadı" />
          )}
        </section>

        {/* Ürün Detayı (Depo & Renk Bazlı) */}
        <section className="mt-6 card p-5" aria-labelledby="urun-detay-title">
          <h2 id="urun-detay-title" className="mb-4 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
            Ürün Detayı (Depo & Renk Bazlı)
          </h2>
          <div className="space-y-3">
            {(data.stok?.groups || []).map((g) => (
              <details key={g.kod} className="border border-border rounded-xl overflow-hidden">
                <summary className="cursor-pointer p-4 bg-surface/50 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-wrap">
                    <span className="font-semibold text-ink">{g.kod}</span>
                    <span className="text-sm text-ink-muted">{g.ad}</span>
                    <Badge variant="neutral" size="sm">{g.seri} seri</Badge>
                    <Badge variant="neutral" size="sm">{g.cuval} çuval</Badge>
                    {g.kismi > 0 && <Badge variant="warning" size="sm">{g.kismi} kısmi</Badge>}
                    {g.eksik > 0 && <Badge variant="danger" size="sm">{g.eksik} eksik</Badge>}
                  </div>
                </summary>
                <div className="p-4 border-t border-border space-y-3">
                  {Object.entries(g.depoSeri || {}).map(([depoId, toplamSeri]) => {
                    const renklerBuDepoda = (g.renks || []).filter((r) => (r.depoSeri?.[depoId] || 0) > 0);
                    return (
                      <div key={depoId} className="mb-3 last:mb-0">
                        <div className="flex items-center gap-2 mb-2">
                          <DepoBadge depoAdi={depoMap[depoId] || `Depo #${depoId}`} />
                          <span className="font-medium tabular-nums text-primary">{toplamSeri} seri</span>
                        </div>
                        <div className="ml-6 flex flex-wrap gap-1">
                          {renklerBuDepoda.map((r) => {
                            const sw = swatch(r.renk);
                            return (
                              <span
                                key={r.renk}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                                style={{ background: sw.bg, color: sw.fg }}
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
              </details>
            ))}
          </div>
          {(data.stok?.groups || []).length === 0 && <Empty text="Detay gösterilecek ürün yok" />}
        </section>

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
          loading={canli}
          submitting={false}
        />
      </main>
    </div>
  );
}

export default StokOzetiSayfa;
