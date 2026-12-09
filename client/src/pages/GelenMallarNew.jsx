import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { Badge, DurumBadge } from '../components/ui/Badge';
import { swatch } from '../renk.js';

function GelenMallarSayfa() {
  const { data, refresh: trikoRefresh, run } = useTriko({ yonetici: true });
  const [viewMode, setViewMode] = useState('bekleyen');
  const [fasoncuEta, setFasoncuEta] = useState(null);
  useEffect(() => {
    const cek = () => api.get('/api/fasoncu/eta').then(setFasoncuEta).catch(() => {});
    cek();
    const t = setInterval(cek, 10000);
    return () => clearInterval(t);
  }, []);

  const tumGelen = useMemo(() => {
    return (data.gelen || []).map((g) => {
      const iso = g.tarih || '';
      const tarihGun = iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10);
      const saat = iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '';
      const kalemler = Array.isArray(g.kalemler) ? g.kalemler : [];
      const ilk = kalemler[0] || {};

      const urunKod = kalemler.length > 1
        ? `${ilk.urunKod || ilk.urun_kod || ilk.kod || '-'} (+${kalemler.length - 1})`
        : (ilk.urunKod || ilk.urun_kod || ilk.kod || g.urunKod || g.urun_kod || '-');

      const modelAd = kalemler.length > 1
        ? kalemler.map((k) => k.urunAd || k.urun_ad || k.ad).filter(Boolean).join(', ') || '-'
        : (ilk.urunAd || ilk.urun_ad || ilk.ad || g.urunAd || g.urun_ad || '-');

      const renkEtiket = kalemler.length > 1
        ? `${kalemler.length} renk`
        : (ilk.renk || g.renk || '-');

      const fasoncuAd = g.gonderAd || g.gonder_ad || g.gonderen || g.gonderenAd || g.fasoncuAd || g.kullanici || '-';

      return {
        id: g.id,
        tarih: tarihGun || '-',
        saat,
        rawTarih: iso,
        not: g.not ?? g.not_metni ?? '',
        durum: g.durum || 'bekliyor',
        fasoncu: fasoncuAd,
        urunKod,
        modelAd,
        renk: renkEtiket,
      };
    }).sort((a, b) => new Date(b.rawTarih || 0) - new Date(a.rawTarih || 0));
  }, [data.gelen]);

  const bekleyenGelen = useMemo(() => tumGelen.filter((g) => g.durum === 'bekliyor'), [tumGelen]);
  const onaylananGelen = useMemo(() => tumGelen.filter((g) => ['onaylandi', 'fasonda', 'girildi'].includes(g.durum)), [tumGelen]);
  const reddedilenGelen = useMemo(() => tumGelen.filter((g) => g.durum === 'reddedildi'), [tumGelen]);

  const displayData = viewMode === 'bekleyen' ? bekleyenGelen : tumGelen;

  const stats = useMemo(() => ({
    bekleyen: bekleyenGelen.length,
    onaylanan: onaylananGelen.length,
    reddedilen: reddedilenGelen.length,
    toplam: tumGelen.length,
  }), [bekleyenGelen, onaylananGelen, reddedilenGelen, tumGelen]);

  const handleOnayla = async (id) => {
    if (!window.confirm('Bu gelen mal bildirimi onaylansın mı?')) return;
    try {
      await run('onaylaGelen', { id });
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  };

  const handleReddet = async (id) => {
    const sebep = prompt('Red sebebi (isteğe bağlı):');
    if (sebep === null) return;
    try {
      await run('reddetGelen', { id, sebep });
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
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
          { id: 'tum', label: 'Tümü', icon: 'list', count: stats.toplam },
        ]}
        activeTab={viewMode}
        onTabChange={setViewMode}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {fasoncuEta && (() => {
          const kalanDk = Math.max(0, Math.ceil((new Date(fasoncuEta.varisZamani).getTime() - Date.now()) / 60000));
          return (
            <div className="card p-4 mb-6 ring-2 ring-primary flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-primary">Fasoncu Yolda 🚚</p>
                <p className="text-base font-semibold text-ink mt-0.5">
                  {fasoncuEta.fasoncuAd} ana depoya geliyor · {kalanDk > 0 ? `Tahmini ${kalanDk} dakika kaldı` : 'Depoya ulaşmış olmalı'}
                </p>
              </div>
              <Badge variant="info" size="md">{kalanDk > 0 ? `~${kalanDk} dk` : 'Vardı'}</Badge>
            </div>
          );
        })()}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Bekleyen Onay</p>
            <p className="mt-1 text-2xl font-semibold text-warning tabular-nums">{stats.bekleyen}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Onaylanan</p>
            <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{stats.onaylanan}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Reddedilen</p>
            <p className="mt-1 text-2xl font-semibold text-danger tabular-nums">{stats.reddedilen}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Bildirim</p>
            <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{stats.toplam}</p>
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
              { key: 'urunKod', header: 'Ürün Kodu', className: 'min-w-[120px] font-semibold' },
              { key: 'modelAd', header: 'Model Adı', className: 'min-w-[170px]' },
              {
                key: 'renk',
                header: 'Renk',
                className: 'min-w-[100px]',
                render: (v) => v && v !== '-' && !v.includes('renk') ? (
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium"
                    style={{ background: swatch(v).grad, color: swatch(v).fg }}
                  >
                    {v}
                  </span>
                ) : v,
              },
              { key: 'not', header: 'Not', className: 'min-w-[150px] truncate max-w-[300px] text-ink-muted' },
              {
                key: 'actions',
                header: 'İşlemler',
                width: '150px',
                render: (_, row) => {
                  if (row.durum !== 'bekliyor') {
                    return <DurumBadge durum={row.durum} size="sm" />;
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
