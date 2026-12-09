import { useMemo, useState } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import { Badge } from '../components/ui/Badge';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';

function BitenlerSayfa({ kullanici, onCikis, refresh }) {
  const [searchQuery, setSearchQuery] = useState('');
  const { data, refresh: trikoRefresh } = useTriko({ yonetici: true, q: searchQuery });

  // Backend GET /api/biten -> [{ kod, items: [{ kod, renk, seri, cuval, son }] }]
  const gruplar = useMemo(() => {
    return (data.biten || []).map((grp) => {
      const items = (grp.items || []).map((it) => ({
        kod: it.kod || grp.kod,
        renk: it.renk || '-',
        seri: Number(it.seri) || 0,
        cuval: Number(it.cuval) || 0,
        son: it.son ? (it.son.includes('T') ? it.son.split('T')[0] : it.son.slice(0, 10)) : '-',
      }));
      return {
        kod: grp.kod,
        items,
        toplamSeri: items.reduce((s, i) => s + i.seri, 0),
        toplamCuval: items.reduce((s, i) => s + i.cuval, 0),
      };
    });
  }, [data.biten]);

  const stats = useMemo(() => {
    const tumKalemler = gruplar.flatMap((g) => g.items);
    const bugun = new Date().toISOString().split('T')[0];
    return {
      urunSayisi: gruplar.length,
      renkSayisi: tumKalemler.length,
      toplamSeri: tumKalemler.reduce((s, i) => s + i.seri, 0),
      bugunBiten: tumKalemler.filter((i) => i.son === bugun).length,
    };
  }, [gruplar]);

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Bitenler"
        subtitle="Stoğu tamamen tükenen ürün ve renklerin sevkiyat özeti"
        searchPlaceholder="Ürün kodu veya renk ara..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
        ]}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Biten Ürün Kodu</p>
            <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{stats.urunSayisi}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Biten Renk Varyantı</p>
            <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{stats.renkSayisi}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Giden Toplam Seri</p>
            <p className="mt-1 text-2xl font-semibold text-accent tabular-nums">{stats.toplamSeri}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Bugün Tükenen</p>
            <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{stats.bugunBiten}</p>
          </div>
        </div>

        {gruplar.length > 0 ? (
          <div className="space-y-4">
            {gruplar.map((group) => (
              <section key={group.kod} className="card overflow-hidden" aria-labelledby={`biten-${group.kod}`}>
                <header className="px-5 py-4 border-b border-border bg-surface/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-soft text-success">
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <h2 id={`biten-${group.kod}`} className="font-semibold text-ink">{group.kod}</h2>
                      <p className="text-sm text-ink-muted">{group.items.length} renk · {group.toplamSeri} seri · {group.toplamCuval} çuval</p>
                    </div>
                  </div>
                  <Badge variant="success" size="sm">Stok Tükendi</Badge>
                </header>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" role="table">
                    <thead>
                      <tr className="border-b border-border text-left text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                        <th className="py-3 px-4 min-w-[140px]">Renk</th>
                        <th className="py-3 px-4 text-right min-w-[100px]">Toplam Seri</th>
                        <th className="py-3 px-4 text-right min-w-[100px]">Toplam Çuval</th>
                        <th className="py-3 px-4 text-right min-w-[140px]">Son Çıkış Tarihi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {group.items.map((b, idx) => (
                        <tr key={`${b.kod}-${b.renk}-${idx}`} className="hover:bg-surface/50 transition-colors">
                          <td className="py-3 px-4">
                            <span
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium"
                              style={{ background: swatch(b.renk).grad, color: swatch(b.renk).fg }}
                            >
                              {b.renk}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-medium text-primary">{b.seri}</td>
                          <td className="py-3 px-4 text-right tabular-nums text-ink">{b.cuval}</td>
                          <td className="py-3 px-4 text-right text-ink-muted whitespace-nowrap">{b.son}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        ) : (
          <Empty text="Stoğu biten ürün kaydı yok" className="py-16" />
        )}
      </main>
    </div>
  );
}

export default BitenlerSayfa;
