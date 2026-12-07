import { useMemo, useState, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { Badge, DepoBadge } from '../components/ui/Badge.jsx';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';
import CuvalSlideOver from '../components/cuval/CuvalSlideOver.jsx';

function CuvalListeSayfa({ kullanici, onCikis, refresh }) {
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ yonetici: true });
  const [expandedDepo, setExpandedDepo] = useState(null);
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
      alert(e.message);
    }
  }, [run]);

  // Depo cards data with cuval details
  const depoCards = useMemo(() => {
    return (data.stok?.depolar || []).map((d) => {
      const seri = d.groups?.reduce((s, g) => s + g.seri, 0) || 0;
      const cuval = d.groups?.reduce((s, g) => s + g.cuval, 0) || 0;
      const kismi = d.groups?.reduce((s, g) => s + g.kismi, 0) || 0;
      return {
        id: d.id,
        ad: d.ad,
        sira: d.sira,
        seri,
        cuval,
        kismi,
        groups: d.groups || [],
      };
    }).sort((a, b) => a.sira - b.sira);
  }, [data.stok?.depolar]);

  const handleToggleDepo = (depoId) => {
    setExpandedDepo(prev => prev === depoId ? null : depoId);
  };

  const handleSilGrup = async (kod, depoId) => {
    if (!window.confirm(`"${kod}" ürün grubu ve tüm renkleri silinsin mi? Bu işlem geri alınamaz.`)) return;
    try {
      await run('silGrup', { kod, depoId });
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Çuvallar"
        subtitle="Depo bazlı çuval listesi ve stok detayları"
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'Yeni Çuval', onClick: handleNewCuval, variant: 'primary', icon: 'plus', shortcut: 'N C' },
        ]}
        search={{
          placeholder: 'Depo, ürün kodu veya renk ara...',
          onChange: () => {},
        }}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {depoCards.length > 0 ? (
          <div className="space-y-4">
            {depoCards.map((depo) => (
              <section key={depo.id} className="card overflow-hidden" aria-labelledby={`depo-${depo.id}-title`}>
                {/* Depo Header */}
                <button
                  onClick={() => handleToggleDepo(depo.id)}
                  className="w-full p-5 flex items-center justify-between gap-4 hover:bg-surface/50 transition-colors text-left focus-ring"
                  aria-expanded={expandedDepo === depo.id}
                  aria-controls={`depo-${depo.id}-content`}
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary shrink-0">
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <h2 id={`depo-${depo.id}-title`} className="font-semibold text-ink truncate">{depo.ad}</h2>
                      <div className="flex items-center gap-3 mt-1 text-sm text-ink-muted">
                        <Badge variant="outline-primary" size="sm">{depo.seri} seri</Badge>
                        <Badge variant="outline" size="sm">{depo.cuval} çuval</Badge>
                        {depo.kismi > 0 && <Badge variant="outline-warning" size="sm">{depo.kismi} kısmi</Badge>}
                        <span className="text-[11px] opacity-60">Sıra: {depo.sira}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <DepoBadge depoAdi={`${depo.groups.length} grup`} />
                    <svg
                      className={`h-5 w-5 text-ink-muted transition-transform ${expandedDepo === depo.id ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                {/* Expanded Content */}
                <div
                  id={`depo-${depo.id}-content`}
                  className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedDepo === depo.id ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}`}
                >
                  <div className="border-t border-border p-4">
                    {/* Depo Summary Cards */}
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

                    {/* Product Groups Table for this depo */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm" role="table">
                        <thead>
                          <tr className="border-b border-border text-left text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                            <th className="pb-3 px-2 min-w-[120px]">Kod</th>
                            <th className="pb-3 px-2 min-w-[200px]">Ürün Adı</th>
                            <th className="pb-3 px-2 text-right min-w-[80px]">Seri</th>
                            <th className="pb-3 px-2 text-right min-w-[80px]">Çuval</th>
                            <th className="pb-3 px-2 text-right min-w-[80px] text-warning">Kısmi</th>
                            <th className="pb-3 px-2 text-right min-w-[80px]">Eksik</th>
                            <th className="pb-3 px-2 min-w-[200px]">Renkler</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {depo.groups.map((g) => (
                            <tr key={g.kod} className="hover:bg-surface/50 transition-colors">
                              <td className="py-3 px-2 font-semibold text-ink">{g.kod}</td>
                              <td className="py-3 px-2 text-ink">{g.ad}</td>
                              <td className="py-3 px-2 text-right tabular-nums font-medium text-ink">{g.seri}</td>
                              <td className="py-3 px-2 text-right tabular-nums text-ink">{g.cuval}</td>
                              <td className="py-3 px-2 text-right tabular-nums text-warning font-medium">{g.kismi > 0 ? g.kismi : '-'}</td>
                              <td className="py-3 px-2 text-right tabular-nums">
                                {g.eksik > 0 ? <Badge variant="danger" size="sm">{g.eksik}</Badge> : '-'}
                              </td>
                              <td className="py-3 px-2">
                                <div className="flex flex-wrap gap-1">
                                  {Object.entries(g.renkler || {}).map(([renk, seri]) => {
                                    const sw = swatch(renk);
                                    return (
                                      <span
                                        key={renk}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                                        style={{ background: sw.bg, color: sw.fg }}
                                      >
                                        {renk} <b>{seri}</b>
                                      </span>
                                    );
                                  })}
                                </div>
                              </td>
                            </tr>
                          ))}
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

        {/* Cuval Form SlideOver */}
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

export default CuvalListeSayfa;