import { useMemo, useState } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { Badge, DurumBadge } from '../components/ui/Badge';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';

function GelenMallarSayfa({ kullanici, onCikis, refresh }) {
  const { data, refresh: trikoRefresh, run } = useTriko({ yonetici: true });
  const [viewMode, setViewMode] = useState('bekleyen');

  // Backend GET /api/gelen-mallar -> { id, gonderAd/gonder_ad, durum, not/not_metni, tarih, kalemler: [...] }
  const tumGelen = useMemo(() => {
    return (data.gelen || []).map((g) => {
      const iso = g.tarih || '';
      const tarihGun = iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10);
      const saat = iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '';
      const kalemler = Array.isArray(g.kalemler) ? g.kalemler : [];
      const ilk = kalemler[0] || {};
      const toplamSeri = kalemler.length > 0
        ? kalemler.reduce((s, k) => s + Number(k.toplamSeri ?? k.toplam_seri ?? k.toplam ?? 0), 0)
        : Number(g.toplamSeri ?? g.seri ?? 0);
      const toplamCuval = kalemler.length > 0
        ? kalemler.reduce((s, k) => s + Number(k.cuval ?? 0), 0)
        : Number(g.cuval ?? 0);
      const urunEtiket = kalemler.length > 1
        ? `${ilk.urunKod || ilk.urun_kod || ilk.urunAd || ilk.urun_ad || 'Ürün'} (+${kalemler.length - 1} kalem)`
        : (ilk.urunKod || ilk.urun_kod || ilk.urunAd || ilk.urun_ad || g.urunKod || '-');
      const renkEtiket = kalemler.length > 1
        ? `${kalemler.length} renk`
        : (ilk.renk || g.renk || '-');

      return {
        id: g.id,
        tarih: tarihGun || '-',
        saat,
        rawTarih: iso,
        not: g.not ?? g.not_metni ?? '',
        durum: g.durum || 'bekliyor',
        fasoncu: g.gonderAd || g.gonder_ad || g.fasoncuAd || '-',
        urun: urunEtiket,
        renk: renkEtiket,
        toplamSeri,
        cuval: toplamCuval,
        kalemler,
      };
    }).sort((a, b) => new Date(b.rawTarih || 0) - new Date(a.rawTarih || 0));
  }, [data.gelen]);

  const bekleyenGelen = useMemo(() => tumGelen.filter((g) => g.durum === 'bekliyor'), [tumGelen]);
  const onaylananGelen = useMemo(() => tumGelen.filter((g) => g.durum === 'onaylandi' || g.durum === 'fasonda' || g.durum === 'girildi'), [tumGelen]);
  const reddedilenGelen = useMemo(() => tumGelen.filter((g) => g.durum === 'reddedildi'), [tumGelen]);

  const displayData = viewMode === 'bekleyen' ? bekleyenGelen : tumGelen;

  const stats = useMemo(() => ({
    bekleyen: bekleyenGelen.length,
    onaylanan: onaylananGelen.length,
    reddedilen: reddedilenGelen.length,
    toplamSeri: tumGelen.reduce((s, i) => s + i.toplamSeri, 0),
  }), [bekleyenGelen, onaylananGelen, reddedilenGelen, tumGelen]);

  const handleOnayla = async (id) => {
    if (!window.confirm('Bu gelen mal bildirimi onaylansın mı?')) return;
    try {
      await run('onaylaGelen', { id });
    } catch (e) {
      alert(e.message);
    }
  };

  const handleReddet = async (id) => {
    const sebep = prompt('Red sebebi (isteğe bağlı):');
    if (sebep === null) return;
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
        tabs={[
          { id: 'bekleyen', label: 'Bekleyen', icon: 'clock', count: stats.bekleyen },
          { id: 'tum', label: 'Tümü', icon: 'list', count: tumGelen.length },
        ]}
        activeTab={viewMode}
        onTabChange={setViewMode}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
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
              { key: 'urun', header: 'Ürün', className: 'min-w-[150px] font-semibold' },
              {
                key: 'renk',
                header: 'Renk',
                className: 'min-w-[90px]',
                render: (v) => v && v !== '-' && !v.includes('renk') ? (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                    style={{ background: swatch(v).bg, color: swatch(v).fg }}
                  >
                    {v}
                  </span>
                ) : v,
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
              { key: 'not', header: 'Not', className: 'min-w-[150px] truncate max-w-[300px] text-ink-muted' },
              {
                key: 'actions',
                header: 'İşlemler',
                width: '140px',
                render: (_, row) => {
                  if (row.durum !== 'bekliyor') {
                    return <span className="text-xs text-ink-muted">{row.durum}</span>;
                  }
                  return (
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOnayla(row.id)}
                        className="btn btn-sm btn-success gap-1.5"
                        title="Onayla"
                      >
                        <span>Onayla</span>
                      </button>
                      <button
                        onClick={() => handleReddet(row.id)}
                        className="btn btn-sm btn-danger gap-1.5"
                        title="Reddet"
                      >
                        <span>Reddet</span>
                      </button>
                    </div>
                  );
                },
              },
            ]}
            pageSize={15}
            sortable
            filterable
            emptyMessage={viewMode === 'bekleyen' ? 'Onay bekleyen bildirim yok' : 'Gelen mal kaydı yok'}
          />
        </section>
      </main>
    </div>
  );
}

export default GelenMallarSayfa;
