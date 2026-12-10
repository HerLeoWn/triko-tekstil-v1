import { useState, useMemo, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { Badge, DurumBadge } from '../components/ui/Badge.jsx';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';
import SevkiyatForm from '../components/giden/SevkiyatForm.jsx';

function GidenMallarSayfa({ kullanici, onCikis, refresh }) {
  const [searchQuery, setSearchQuery] = useState('');
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ yonetici: true, q: searchQuery });
  const [sevkiyatFormOpen, setSevkiyatFormOpen] = useState(false);
  const [editingSevkiyat, setEditingSevkiyat] = useState(null);
  const [selectedRows, setSelectedRows] = useState([]);
  const [viewMode, setViewMode] = useState('table');

  const sevkiyatlar = useMemo(() => {
    return (data.giden || []).map((s) => {
      const iso = s.tarih || '';
      const tarihGun = iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10);
      const saat = iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '';
      return {
        id: s.id,
        tarih: tarihGun || '-',
        saat,
        rawTarih: iso,
        depo: typeof s.depo === 'object' ? (s.depo?.ad || '-') : (s.depo || '-'),
        urun: s.kod || s.urun?.kod || '-',
        renk: s.renk || '-',
        toplamSeri: Number(s.seri) || 0,
        cuval: Number(s.cuvalAdedi ?? s.cuval_adedi ?? s.cuval) || 0,
        cuvalIci: Number(s.cuvalIci ?? s.cuval_ici) || 0,
        stok: s.stok ?? 1,
        ozet: s.ozet || '',
        kalemler: s.kalemler || [],
      };
    }).sort((a, b) => new Date(b.rawTarih || 0) - new Date(a.rawTarih || 0));
  }, [data.giden]);

  const sevkiyatByDepo = useMemo(() => {
    const groups = {};
    sevkiyatlar.forEach((s) => {
      const key = s.depo || 'Diğer';
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    });
    return Object.entries(groups).map(([depo, items]) => ({
      depo,
      items,
      toplamSeri: items.reduce((sum, i) => sum + i.toplamSeri, 0),
      toplamCuval: items.reduce((sum, i) => sum + i.cuval, 0),
    })).sort((a, b) => b.toplamSeri - a.toplamSeri);
  }, [sevkiyatlar]);

  const stats = useMemo(() => ({
    toplamSevkiyat: sevkiyatlar.length,
    toplamSeri: sevkiyatlar.reduce((s, i) => s + i.toplamSeri, 0),
    toplamCuval: sevkiyatlar.reduce((s, i) => s + i.cuval, 0),
    stoktanDusen: sevkiyatlar.filter((i) => Number(i.stok) === 1).length,
  }), [sevkiyatlar]);

  const handleNewSevkiyat = useCallback(() => {
    setEditingSevkiyat(null);
    setSevkiyatFormOpen(true);
  }, []);

  const handleEditSevkiyat = useCallback((sevkiyat) => {
    setEditingSevkiyat(sevkiyat);
    setSevkiyatFormOpen(true);
  }, []);

  const handleSevkiyatSubmit = useCallback(async (payload) => {
    try {
      if (editingSevkiyat) {
        await run('guncelleGiden', { ...payload, id: editingSevkiyat.id });
      } else {
        await run('ekleGiden', payload);
      }
      setSevkiyatFormOpen(false);
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  }, [editingSevkiyat, run]);

  const handleSilSevkiyat = async (id) => {
    if (!window.confirm('Bu sevkiyat silinsin mi? Stok geri eklenecektir.')) return;
    try {
      await run('silGiden', { id });
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedRows.length === 0) return;
    const ids = selectedRows.map((r) => r.id);
    if (action === 'sil') {
      if (!window.confirm(`${ids.length} sevkiyat silinsin mi?`)) return;
      try {
        await run('silGidenToplu', { ids });
        setSelectedRows([]);
      } catch (e) {
        (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
      }
    }
  };

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Giden Mallar"
        subtitle="Sevkiyat listesi ve çoklu depo sevkiyat oluşturma"
        searchPlaceholder="Depo, ürün kodu veya renk ara..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'Yeni Sevkiyat', onClick: handleNewSevkiyat, variant: 'primary', icon: 'truck', shortcut: 'N S' },
        ]}
        tabs={[
          { id: 'table', label: 'Tablo', icon: 'table', count: sevkiyatlar.length },
          { id: 'cards', label: 'Depo Bazlı', icon: 'grid', count: sevkiyatByDepo.length },
        ]}
        activeTab={viewMode}
        onTabChange={setViewMode}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Sevkiyat</p>
            <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{stats.toplamSevkiyat}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Seri</p>
            <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{stats.toplamSeri}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Çuval Adedi</p>
            <p className="mt-1 text-2xl font-semibold text-accent tabular-nums">{stats.toplamCuval}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Stoktan Düşen</p>
            <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{stats.stoktanDusen}</p>
          </div>
        </div>

        {viewMode === 'table' ? (
          <section className="card p-0" aria-labelledby="sevkiyat-tablo-title">
            <div className="border-b border-border px-5 py-4 flex items-center justify-between">
              <h2 id="sevkiyat-tablo-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                Sevkiyat Listesi ({sevkiyatlar.length})
              </h2>
              {selectedRows.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-ink-muted">{selectedRows.length} seçili</span>
                  <button onClick={() => handleBulkAction('sil')} className="btn-ghost btn-sm text-danger hover:bg-danger-soft">
                    Seçili Sil
                  </button>
                  <button onClick={() => setSelectedRows([])} className="btn-ghost btn-sm">Temizle</button>
                </div>
              )}
            </div>
            <DataTable
              data={sevkiyatlar}
              columns={[
                {
                  key: 'select',
                  header: '',
                  width: '40px',
                  render: (_, row) => (
                    <input
                      type="checkbox"
                      checked={selectedRows.some((s) => s.id === row.id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedRows((prev) => [...prev, row]);
                        else setSelectedRows((prev) => prev.filter((s) => s.id !== row.id));
                      }}
                      className="rounded border-border"
                    />
                  ),
                },
                { key: 'tarih', header: 'Tarih', className: 'font-medium min-w-[80px] sm:min-w-[110px] whitespace-nowrap' },
                { key: 'saat', header: 'Saat', className: 'min-w-[50px] sm:min-w-[70px] whitespace-nowrap text-ink-muted' },
                {
                  key: 'stok',
                  header: 'Kaynak',
                  className: 'min-w-[70px] sm:min-w-[100px]',
                  render: (v) => (
                    <Badge variant={Number(v) === 1 ? 'success' : 'neutral'} size="sm">
                      {Number(v) === 1 ? 'Stoktan' : 'Manuel'}
                    </Badge>
                  ),
                },
                {
                  key: 'depo',
                  header: 'Depo',
                  className: 'min-w-[100px] sm:min-w-[130px]',
                  render: (v) => <Badge variant="depo" size="sm">{v}</Badge>,
                },
                { key: 'urun', header: 'Ürün Kodu', className: 'min-w-[90px] sm:min-w-[120px] font-semibold' },
                {
                  key: 'renk',
                  header: 'Renk',
                  className: 'min-w-[70px] sm:min-w-[90px]',
                  render: (v) => v && v !== '-' ? (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                      style={{ background: swatch(v).grad, color: swatch(v).fg }}
                    >
                      {v}
                    </span>
                  ) : '-',
                },
                {
                  key: 'toplamSeri',
                  header: 'Seri',
                  className: 'tabular-nums text-right min-w-[60px] sm:min-w-[80px] font-medium text-primary',
                },
                {
                  key: 'cuval',
                  header: 'Çuval',
                  className: 'tabular-nums text-right min-w-[50px] sm:min-w-[70px]',
                },
                { key: 'ozet', header: 'Detay / Özet', className: 'min-w-[120px] sm:min-w-[160px] text-ink-muted text-xs' },
                {
                  key: 'actions',
                  header: 'İşlemler',
                  width: '100px',
                  render: (_, row) => (
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleEditSevkiyat(row)}
                        className="p-1.5 rounded-lg text-ink-muted hover:bg-surface hover:text-primary transition-colors focus-ring"
                        aria-label={`${row.urun} düzenle`}
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleSilSevkiyat(row.id)}
                        className="p-1.5 rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors focus-ring"
                        aria-label={`${row.urun} sil`}
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ),
                },
              ]}
              pageSize={15}
              sortable
              filterable
              emptyMessage="Sevkiyat kaydı yok"
            />
          </section>
        ) : (
          <section aria-labelledby="sevkiyat-depo-title">
            <h2 id="sevkiyat-depo-title" className="sr-only">Depo Bazlı Sevkiyatlar</h2>
            {sevkiyatByDepo.length > 0 ? (
              <div className="space-y-4">
                {sevkiyatByDepo.map((group) => (
                  <article key={group.depo} className="card overflow-hidden">
                    <header className="px-5 py-4 border-b border-border bg-surface/50">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                          </svg>
                        </div>
                        <div>
                          <h3 className="font-semibold text-ink">{group.depo}</h3>
                          <p className="text-sm text-ink-muted">{group.items.length} sevkiyat · {group.toplamSeri} seri · {group.toplamCuval} çuval</p>
                        </div>
                      </div>
                    </header>
                    <div className="divide-y divide-border/50">
                      {group.items.map((s) => (
                        <div key={s.id} className="px-5 py-3 hover:bg-surface/50 transition-colors flex flex-col sm:flex-row sm:items-center gap-3">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <Badge variant={Number(s.stok) === 1 ? 'success' : 'neutral'} size="sm">
                              {Number(s.stok) === 1 ? 'Stoktan' : 'Manuel'}
                            </Badge>
                            <div className="min-w-0">
                              <p className="font-medium text-ink truncate">{s.urun} <span className="font-normal text-ink-muted">({s.renk})</span></p>
                              <p className="text-sm text-ink-muted">{s.tarih} {s.saat} {s.ozet ? `· ${s.ozet}` : ''}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-sm shrink-0">
                            <span className="font-medium tabular-nums text-primary">{s.toplamSeri} seri</span>
                            <span className="tabular-nums text-ink-muted">{s.cuval} çv</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleEditSevkiyat(s)}
                              className="p-1.5 rounded-lg text-ink-muted hover:bg-surface hover:text-primary transition-colors"
                              aria-label={`${s.urun} düzenle`}
                            >
                              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleSilSevkiyat(s.id)}
                              className="p-1.5 rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors"
                              aria-label={`${s.urun} sil`}
                            >
                              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty text="Sevkiyat kaydı yok" className="py-16" />
            )}
          </section>
        )}

        <SevkiyatForm
          isOpen={sevkiyatFormOpen}
          onClose={() => { setSevkiyatFormOpen(false); setEditingSevkiyat(null); }}
          onSubmit={handleSevkiyatSubmit}
          initialData={editingSevkiyat || {}}
          depolar={data.depolar || []}
          stokData={data.stok}
          loading={false}
          submitting={false}
        />
      </main>
    </div>
  );
}

export default GidenMallarSayfa;
