import { useMemo, useState } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { Badge, DurumBadge } from '../components/ui/Badge.jsx';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';

function GelenMallarSayfa({ kullanici, onCikis, refresh }) {
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ yonetici: true });
  const [viewMode, setViewMode] = useState('bekleyen'); // 'bekleyen' | 'tum'

  const tumGelen = useMemo(() => {
    return (data.gelen || []).map((g) => ({
      id: g.id,
      tarih: g.tarih,
      saat: g.saat,
      not: g.not,
      durum: g.durum || 'bekliyor',
      fasoncu: g.fasoncu?.ad || '-',
      fasoncuId: g.fasoncu_id,
      depo: g.depo?.ad || '-',
      urun: g.urun?.kod || '-',
      urunAd: g.urun?.ad || '-',
      renk: g.renk || '-',
      seri: g.seri,
      cuval: g.cuval,
      kismi: g.kismi,
      toplamSeri: (g.cuval || 0) * (g.seri || 0) + (g.kismi || 0),
      onaylayan: g.onaylayan,
      onayTarih: g.onay_tarih,
      createdAt: g.created_at,
    })).sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
  }, [data.gelen]);

  const bekleyenGelen = useMemo(() => tumGelen.filter(g => g.durum === 'bekliyor'), [tumGelen]);
  const onaylananGelen = useMemo(() => tumGelen.filter(g => g.durum === 'onaylandi'), [tumGelen]);
  const reddedilenGelen = useMemo(() => tumGelen.filter(g => g.durum === 'reddedildi'), [tumGelen]);

  const displayData = viewMode === 'bekleyen' ? bekleyenGelen : tumGelen;

  const stats = useMemo(() => ({
    bekleyen: bekleyenGelen.length,
    onaylanan: onaylananGelen.length,
    reddedilen: reddedilenGelen.length,
    toplamSeri: tumGelen.reduce((s, i) => s + i.toplamSeri, 0),
  }), [bekleyenGelen, onaylananGelen, reddedilenGelen, tumGelen]);

  const handleOnayla = async (id) => {
    if (!window.confirm('Bu gelen mal onaylansın mı? Stok eklenecek.')) return;
    try {
      await run('onaylaGelen', { id });
    } catch (e) {
      alert(e.message);
    }
  };

  const handleReddet = async (id) => {
    const sebep = prompt('Red sebebi (isteğe bağlı):');
    if (sebep === null) return; // User cancelled
    try {
      await run('reddetGelen', { id, sebep });
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Gelen Mallar"
        subtitle="Fasoncu gelen mal bildirimleri ve onaylama"
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
        ]}
        search={{
          placeholder: 'Fasoncu, depo, ürün veya not ara...',
          onChange: () => {},
        }}
        tabs={[
          { id: 'bekleyen', label: 'Bekleyen', icon: 'clock', count: stats.bekleyen },
          { id: 'tum', label: 'Tümü', icon: 'list', count: tumGelen.length },
        ]}
        activeTab={viewMode}
        onTabChange={setViewMode}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="card p-4 border-l-4 border-warning">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Bekleyen Onay</p>
            <p className="mt-1 text-2xl font-semibold text-warning tabular-nums">{stats.bekleyen}</p>
          </div>
          <div className="card p-4 border-l-4 border-success">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Onaylanan</p>
            <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{stats.onaylanan}</p>
          </div>
          <div className="card p-4 border-l-4 border-danger">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Reddedilen</p>
            <p className="mt-1 text-2xl font-semibold text-danger tabular-nums">{stats.reddedilen}</p>
          </div>
          <div className="card p-4 border-l-4 border-primary">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Seri</p>
            <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{stats.toplamSeri}</p>
          </div>
        </div>

        {/* Table */}
        <section className="card p-0" aria-labelledby="gelen-tablo-title">
          <div className="border-b border-border px-5 py-4 flex items-center justify-between">
            <h2 id="gelen-tablo-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
              {viewMode === 'bekleyen' ? 'Onay Bekleyen Bildirimler' : 'Tüm Gelen Mallar'} ({displayData.length})
            </h2>
          </div>
          <DataTable
            data={displayData}
            columns={[
              { key: 'tarih', header: 'Tarih', className: 'min-w-[110px] whitespace-nowrap' },
              { key: 'saat', header: 'Saat', className: 'min-w-[70px] whitespace-nowrap text-ink-muted' },
              {
                key: 'durum',
                header: 'Durum',
                className: 'min-w-[110px]',
                render: (v) => <DurumBadge durum={v} size="sm" />,
              },
              { key: 'fasoncu', header: 'Fasoncu', className: 'min-w-[140px] font-medium' },
              { key: 'depo', header: 'Depo', className: 'min-w-[140px]',
                render: (v) => <Badge variant="depo" size="sm">{v}</Badge>
              },
              { key: 'urun', header: 'Ürün', className: 'min-w-[120px] font-semibold' },
              { key: 'renk', header: 'Renk', className: 'min-w-[80px]',
                render: (v) => v !== '-' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                        style={{ background: swatch(v).bg, color: swatch(v).fg }}>
                    {v}
                  </span>
                ) : '-'
              },
              {
                key: 'toplamSeri',
                header: 'Seri',
                className: 'tabular-nums text-right min-w-[80px] font-medium text-primary',
              },
              {
                key: 'cuval',
                header: 'Çuval',
                className: 'tabular-nums text-right min-w-[70px]',
              },
              {
                key: 'kismi',
                header: 'Kısmi',
                className: 'tabular-nums text-right min-w-[70px] text-warning',
                render: (v) => v > 0 ? <span className="font-medium">{v}</span> : '-',
              },
              { key: 'not', header: 'Not', className: 'min-w-[150px] truncate max-w-[300px] text-ink-muted' },
              {
                key: 'actions',
                header: 'İşlemler',
                width: '140px',
                render: (_, row) => {
                  if (row.durum !== 'bekliyor') {
                    return (
                      <div className="flex items-center justify-end gap-1 text-[11px] text-ink-muted">
                        {row.durum === 'onaylandi' && row.onaylayan && (
                          <span className="flex items-center gap-1">
                            <svg className="h-3.5 w-3.5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            {row.onaylayan}
                          </span>
                        )}
                        {row.durum === 'reddedildi' && (
                          <span className="flex items-center gap-1 text-danger">
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            Red
                          </span>
                        )}
                      </div>
                    );
                  }
                  return (
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOnayla(row.id)}
                        className="btn btn-sm btn-success gap-1.5"
                        title="Onayla"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="hidden sm:inline">Onayla</span>
                      </button>
                      <button
                        onClick={() => handleReddet(row.id)}
                        className="btn btn-sm btn-danger gap-1.5"
                        title="Reddet"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        <span className="hidden sm:inline">Reddet</span>
                      </button>
                    </div>
                  );
                },
              },
            ]}
            pageSize={15}
            sortable
            filterable
            striped
            hoverable
            emptyMessage={viewMode === 'bekleyen' ? 'Onay bekleyen bildirim yok' : 'Gelen mal kaydı yok'}
            virtualized
            rowHeight={52}
          />
        </section>
      </main>
    </div>
  );
}

export default GelenMallarSayfa;