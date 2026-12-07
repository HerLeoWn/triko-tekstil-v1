import { useMemo, useState, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import { PageHeader } from '../components/ui/PageHeader.jsx';
import { DataTable } from '../components/ui/DataTable.jsx';
import { StatCards, MUHASEBE_OZET_CARDS } from '../components/ui/StatCards.jsx';
import { Badge, DurumBadge } from '../components/ui/Badge.jsx';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';

function MuhasebePanelSayfa({ kullanici, onCikis, refresh }) {
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ muhasebe: true });
  const [filterTarih, setFilterTarih] = useState({ baslangic: '', bitis: '' });
  const [filterTip, setFilterTip] = useState('tum'); // 'tum' | 'gelen' | 'giden' | 'fason'

  // Combine all movements for unified table
  const tumHareketler = useMemo(() => {
    const hareketler = [];

    // Gelen (incoming to depo)
    (data.gelen || []).forEach(g => {
      if (g.durum === 'onaylandi') {
        hareketler.push({
          id: g.id,
          tarih: g.tarih,
          saat: g.saat,
          tip: 'gelen',
          tipLabel: 'Gelen Mal',
          tipIcon: 'download',
          depo: g.depo?.ad || '-',
          fasoncu: g.fasoncu?.ad || '-',
          urun: g.urun?.kod || '-',
          urunAd: g.urun?.ad || '-',
          renk: g.renk || '-',
          seri: g.seri,
          cuval: g.cuval,
          kismi: g.kismi,
          toplamSeri: (g.cuval || 0) * (g.seri || 0) + (g.kismi || 0),
          not: g.not,
          arac: g.arac,
          onaylayan: g.onaylayan,
          onayTarih: g.onay_tarih,
        });
      }
    });

    // Giden (outgoing from depo)
    (data.giden || []).forEach(g => {
      hareketler.push({
        id: g.id,
        tarih: g.tarih,
        saat: g.saat,
        tip: 'giden',
        tipLabel: 'Giden Mal',
        tipIcon: 'upload',
        depo: g.depo?.ad || '-',
        fasoncu: g.fasoncu?.ad || '-',
        urun: g.urun?.kod || '-',
        urunAd: g.urun?.ad || '-',
        renk: g.renk || '-',
        seri: g.seri,
        cuval: g.cuval,
        kismi: g.kismi,
        toplamSeri: (g.cuval || 0) * (g.seri || 0) + (g.kismi || 0),
        not: g.not,
        arac: g.arac,
        durum: g.durum || 'bekliyor',
      });
    });

    // Fason hareketleri
    (data.fason_hareketleri || []).forEach(f => {
      hareketler.push({
        id: f.id,
        tarih: f.tarih,
        saat: f.saat,
        tip: 'fason',
        tipLabel: 'Fason İşlem',
        tipIcon: 'git-branch',
        depo: f.depo?.ad || '-',
        fasoncu: f.fasoncu?.ad || '-',
        urun: f.urun?.kod || '-',
        urunAd: f.urun?.ad || '-',
        renk: f.renk || '-',
        seri: f.seri,
        cuval: f.cuval,
        kismi: f.kismi,
        toplamSeri: (f.cuval || 0) * (f.seri || 0) + (f.kismi || 0),
        not: f.not,
        durum: f.durum || 'bekliyor',
      });
    });

    // Bitenler
    (data.biten || []).forEach(b => {
      hareketler.push({
        id: b.id,
        tarih: b.tarih,
        saat: b.saat,
        tip: 'biten',
        tipLabel: 'Tamamlanan',
        tipIcon: 'check-circle',
        depo: b.depo?.ad || '-',
        fasoncu: b.fasoncu?.ad || '-',
        urun: b.urun?.kod || '-',
        urunAd: b.urun?.ad || '-',
        renk: b.renk || '-',
        seri: b.seri,
        cuval: b.cuval,
        kismi: b.kismi,
        toplamSeri: (b.cuval || 0) * (b.seri || 0) + (b.kismi || 0),
        not: b.not,
        arac: b.arac,
      });
    });

    return hareketler.sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
  }, [data.gelen, data.giden, data.fason_hareketleri, data.biten]);

  // Filtered data
  const filteredHareketler = useMemo(() => {
    return tumHareketler.filter(h => {
      // Tip filter
      if (filterTip !== 'tum' && h.tip !== filterTip) return false;

      // Date range filter
      if (filterTarih.baslangic && h.tarih < filterTarih.baslangic) return false;
      if (filterTarih.bitis && h.tarih > filterTarih.bitis) return false;

      return true;
    });
  }, [tumHareketler, filterTip, filterTarih]);

  // Stats
  const stats = useMemo(() => {
    const gelen = tumHareketler.filter(h => h.tip === 'gelen');
    const giden = tumHareketler.filter(h => h.tip === 'giden');
    const fason = tumHareketler.filter(h => h.tip === 'fason');
    const stok = data.stok?.totals?.seri || 0;

    return {
      gelen: { count: gelen.length, seri: gelen.reduce((s, h) => s + h.toplamSeri, 0) },
      giden: { count: giden.length, seri: giden.reduce((s, h) => s + h.toplamSeri, 0) },
      fason: { count: fason.length, seri: fason.reduce((s, h) => s + h.toplamSeri, 0) },
      stok: { seri: stok },
      toplam: {
        count: tumHareketler.length,
        seri: tumHareketler.reduce((s, h) => s + h.toplamSeri, 0),
      },
    };
  }, [tumHareketler, data.stok]);

  const tipCards = useMemo(() => [
    { ...MUHASEBE_OZET_CARDS[0], value: stats.gelen.seri, subtitle: `${stats.gelen.count} işlem` },
    { ...MUHASEBE_OZET_CARDS[1], value: stats.giden.seri, subtitle: `${stats.giden.count} işlem` },
    { ...MUHASEBE_OZET_CARDS[2], value: stats.fason.seri, subtitle: `${stats.fason.count} işlem` },
    { ...MUHASEBE_OZET_CARDS[3], value: stats.stok.seri, subtitle: 'Mevcut stok' },
  ], [stats]);

  const handleExport = useCallback(() => {
    // Export to CSV
    const headers = ['Tarih', 'Saat', 'Tip', 'Depo', 'Fasoncu', 'Ürün', 'Renk', 'Seri', 'Çuval', 'Kısmi', 'Toplam Seri', 'Araç', 'Not'];
    const rows = filteredHareketler.map(h => [
      h.tarih,
      h.saat,
      h.tipLabel,
      h.depo,
      h.fasoncu || '-',
      h.urun,
      h.renk,
      h.seri,
      h.cuval,
      h.kismi,
      h.toplamSeri,
      h.arac || '-',
      h.not || '-',
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `muhasebe-hareketler-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }, [filteredHareketler]);

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Muhasebe Paneli"
        subtitle="Tüm hareketlerin birleşik görüntüsü, filtreleme ve dışa aktarma"
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'CSV Dışa Aktar', onClick: handleExport, variant: 'ghost', icon: 'download' },
        ]}
        search={{
          placeholder: 'Ürün, depo, fasoncu, araç ara...',
          onChange: () => {},
        }}
        filters={{
          type: 'multi',
          items: [
            { value: 'tum', label: 'Tümü' },
            { value: 'gelen', label: 'Gelen' },
            { value: 'giden', label: 'Giden' },
            { value: 'fason', label: 'Fason' },
            { value: 'biten', label: 'Tamamlanan' },
          ],
          value: filterTip,
          onChange: setFilterTip,
        }}
        dateRange={{
          start: filterTarih.baslangic,
          end: filterTarih.bitis,
          onChange: setFilterTarih,
        }}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Summary Cards */}
        <StatCards cards={tipCards} columns={4} className="mb-6" />

        {/* Filters Bar */}
        <div className="card p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="text-sm text-ink-muted">Gösterilen: <strong className="text-ink">{filteredHareketler.length}</strong> / {tumHareketler.length} kayıt</span>
              {filterTarih.baslangic || filterTarih.bitis ? (
                <Badge variant="outline-primary" size="sm" className="gap-1">
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  {filterTarih.baslangic} → {filterTarih.bitis || 'bugün'}
                  <button onClick={() => setFilterTarih({ baslangic: '', bitis: '' })} className="ml-1 hover:text-danger">×</button>
                </Badge>
              ) : null}
              {filterTip !== 'tum' && (
                <Badge variant="outline" size="sm" className="gap-1">
                  Tip: {filterTip}
                  <button onClick={() => setFilterTip('tum')} className="ml-1 hover:text-danger">×</button>
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleExport} className="btn-ghost btn-sm gap-1.5">
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                CSV
              </button>
            </div>
          </div>
        </div>

        {/* Unified Movement Table */}
        <section className="card p-0" aria-labelledby="hareket-tablo-title">
          <div className="border-b border-border px-5 py-4 flex items-center justify-between">
            <h2 id="hareket-tablo-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
              Hareket Listesi ({filteredHareketler.length})
            </h2>
            <div className="flex items-center gap-2 text-sm text-ink-muted">
              Toplam Seri: <strong className="text-primary tabular-nums">{filteredHareketler.reduce((s, h) => s + h.toplamSeri, 0)}</strong>
            </div>
          </div>
          <DataTable
            data={filteredHareketler}
            columns={[
              { key: 'tarih', header: 'Tarih', className: 'min-w-[110px] whitespace-nowrap' },
              { key: 'saat', header: 'Saat', className: 'min-w-[70px] whitespace-nowrap text-ink-muted' },
              {
                key: 'tip',
                header: 'Tip',
                className: 'min-w-[120px]',
                render: (v, row) => {
                  const colors = {
                    gelen: 'outline-success',
                    giden: 'outline-primary',
                    fason: 'outline-accent',
                    biten: 'outline',
                  };
                  const icons = {
                    gelen: 'download',
                    giden: 'upload',
                    fason: 'git-branch',
                    biten: 'check-circle',
                  };
                  return (
                    <Badge variant={colors[v] || 'outline'} size="sm" className="gap-1">
                      {row.tipLabel}
                    </Badge>
                  );
                },
              },
              { key: 'depo', header: 'Depo', className: 'min-w-[140px]', render: (v) => <Badge variant="depo" size="sm">{v}</Badge> },
              { key: 'fasoncu', header: 'Fasoncu', className: 'min-w-[140px] text-ink-muted', render: (v) => v || '-' },
              { key: 'urun', header: 'Ürün', className: 'min-w-[120px] font-semibold' },
              { key: 'renk', header: 'Renk', className: 'min-w-[80px]',
                render: (v) => v !== '-' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                        style={{ background: swatch(v).bg, color: swatch(v).fg }}>
                    {v}
                  </span>
                ) : '-'
              },
              { key: 'toplamSeri', header: 'Seri', className: 'tabular-nums text-right min-w-[80px] font-medium text-primary' },
              { key: 'cuval', header: 'Çuval', className: 'tabular-nums text-right min-w-[70px]' },
              { key: 'kismi', header: 'Kısmi', className: 'tabular-nums text-right min-w-[70px] text-warning',
                render: (v) => v > 0 ? <span className="font-medium">{v}</span> : '-' },
              { key: 'arac', header: 'Araç', className: 'min-w-[120px] font-mono text-sm text-ink-muted', render: (v) => v || '-' },
              { key: 'not', header: 'Not', className: 'min-w-[150px] truncate max-w-[300px] text-ink-muted' },
              {
                key: 'durum',
                header: 'Durum',
                width: '110px',
                render: (v, row) => {
                  if (!v) return '-';
                  if (row.tip === 'gelen') return <DurumBadge durum={v} size="sm" />;
                  if (row.tip === 'giden' || row.tip === 'fason') return <DurumBadge durum={v} size="sm" />;
                  return <Badge variant="success" size="sm">Tamamlandı</Badge>;
                },
              },
            ]}
            pageSize={20}
            sortable
            filterable
            striped
            hoverable
            emptyMessage="Filtreye uygun hareket bulunamadı"
            virtualized
            rowHeight={52}
          />
        </section>
      </main>
    </div>
  );
}

export default MuhasebePanelSayfa;