import { useMemo, useState } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge, DurumBadge } from '../components/ui/Badge.jsx';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';

function BitenlerSayfa({ kullanici, onCikis, refresh }) {
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ yonetici: true });
  const [expandedRow, setExpandedRow] = useState(null);

  const bitenler = useMemo(() => {
    return (data.biten || []).map((b) => ({
      id: b.id,
      tarih: b.tarih,
      saat: b.saat,
      arac: b.arac,
      not: b.not,
      durum: b.durum || 'tamamlandi',
      depo: b.depo?.ad || '-',
      urun: b.urun?.kod || '-',
      urunAd: b.urun?.ad || '-',
      renk: b.renk || '-',
      seri: b.seri,
      cuval: b.cuval,
      kismi: b.kismi,
      toplamSeri: (b.cuval || 0) * (b.seri || 0) + (b.kismi || 0),
      gidenId: b.giden_id,
      createdAt: b.created_at,
    })).sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
  }, [data.biten]);

  // Group by date
  const groupedByDate = useMemo(() => {
    const groups = {};
    bitenler.forEach(b => {
      const key = b.tarih;
      if (!groups[key]) groups[key] = [];
      groups[key].push(b);
    });
    return Object.entries(groups)
      .map(([tarih, items]) => ({
        tarih,
        items,
        toplamSeri: items.reduce((s, i) => s + i.toplamSeri, 0),
        toplamCuval: items.reduce((s, i) => s + i.cuval, 0),
      }))
      .sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
  }, [bitenler]);

  const stats = useMemo(() => ({
    toplamIs: bitenler.length,
    toplamSeri: bitenler.reduce((s, i) => s + i.toplamSeri, 0),
    toplamCuval: bitenler.reduce((s, i) => s + i.cuval, 0),
    bugun: bitenler.filter(i => i.tarih === new Date().toISOString().split('T')[0]).length,
  }), [bitenler]);

  const handleGeriAl = async (id) => {
    if (!window.confirm('Bu işlem "Bitenler" listesinden çıkarılıp "Giden Mallar"a geri alınacak. Devam?')) return;
    try {
      await run('geriAlBiten', { id });
    } catch (e) {
      alert(e.message);
    }
  };

  const handleSilBiten = async (id) => {
    if (!window.confirm('Bu kayıt kalıcı olarak silinecek. Emin misiniz?')) return;
    try {
      await run('silBiten', { id });
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Bitenler"
        subtitle="Tamamlanmış sevkiyatlar ve geri alma işlemleri"
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
        ]}
        search={{
          placeholder: 'Tarih, araç, depo veya ürün ara...',
          onChange: () => {},
        }}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam İş</p>
            <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{stats.toplamIs}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Seri</p>
            <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{stats.toplamSeri}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Tam Çuval</p>
            <p className="mt-1 text-2xl font-semibold text-accent tabular-nums">{stats.toplamCuval}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Bugün</p>
            <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{stats.bugun}</p>
          </div>
        </div>

        {/* Grouped by Date */}
        {groupedByDate.length > 0 ? (
          <div className="space-y-4">
            {groupedByDate.map((group) => (
              <section key={group.tarih} className="card overflow-hidden" aria-labelledby={`date-${group.tarih}`}>
                <header className="px-5 py-4 border-b border-border bg-surface/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-soft text-success">
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h2 id={`date-${group.tarih}`} className="font-semibold text-ink">{group.tarih}</h2>
                      <p className="text-sm text-ink-muted">{group.items.length} iş · {group.toplamSeri} seri · {group.toplamCuval} çuval</p>
                    </div>
                  </div>
                </header>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" role="table">
                    <thead>
                      <tr className="border-b border-border text-left text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                        <th className="pb-3 px-4 min-w-[70px]">Saat</th>
                        <th className="pb-3 px-4 min-w-[120px]">Araç</th>
                        <th className="pb-3 px-4 min-w-[140px]">Depo</th>
                        <th className="pb-3 px-4 min-w-[120px]">Ürün</th>
                        <th className="pb-3 px-4 min-w-[80px]">Renk</th>
                        <th className="pb-3 px-4 text-right min-w-[80px]">Seri</th>
                        <th className="pb-3 px-4 text-right min-w-[70px]">Çuval</th>
                        <th className="pb-3 px-4 text-right min-w-[70px] text-warning">Kısmi</th>
                        <th className="pb-3 px-4 min-w-[150px]">Not</th>
                        <th className="pb-3 px-4 text-right min-w-[100px]">İşlemler</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {group.items.map((b) => (
                        <tr key={b.id} className="hover:bg-surface/50 transition-colors">
                          <td className="py-3 px-4 text-ink-muted whitespace-nowrap">{b.saat}</td>
                          <td className="py-3 px-4 font-mono text-sm text-ink">{b.arac || '-'}</td>
                          <td className="py-3 px-4">
                            <Badge variant="depo" size="sm">{b.depo}</Badge>
                          </td>
                          <td className="py-3 px-4 font-medium text-ink">{b.urun}</td>
                          <td className="py-3 px-4">
                            {b.renk && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                                    style={{ background: swatch(b.renk).bg, color: swatch(b.renk).fg }}>
                                {b.renk}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-medium text-primary">{b.toplamSeri}</td>
                          <td className="py-3 px-4 text-right tabular-nums text-ink">{b.cuval}</td>
                          <td className="py-3 px-4 text-right tabular-nums text-warning font-medium">{b.kismi > 0 ? b.kismi : '-'}</td>
                          <td className="py-3 px-4 text-ink-muted truncate max-w-[200px]">{b.not || '-'}</td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleGeriAl(b.id)}
                                className="p-1.5 rounded-lg text-ink-muted hover:bg-surface hover:text-primary transition-colors focus-ring"
                                title="Geri Al (Giden Mallar'a taşı)"
                                aria-label={`${b.id} geri al`}
                              >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleSilBiten(b.id)}
                                className="p-1.5 rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors focus-ring"
                                title="Sil"
                                aria-label={`${b.id} sil`}
                              >
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        ) : (
          <Empty text="Bitmiş iş kaydı yok" className="py-16" />
        )}
      </main>
    </div>
  );
}

export default BitenlerSayfa;