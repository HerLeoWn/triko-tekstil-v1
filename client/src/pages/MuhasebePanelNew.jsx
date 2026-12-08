import { useMemo, useState, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { StatCards, MUHASEBE_OZET_CARDS } from '../components/ui/StatCards.jsx';
import { Badge, DurumBadge, DepoBadge } from '../components/ui/Badge';
import { swatch } from '../renk.js';

function MuhasebePanelSayfa({ activeTab }) {
  const { data, refresh: trikoRefresh } = useTriko({ muhasebe: true });
  const [filterTip, setFilterTip] = useState('tum');
  const [seciliDepo, setSeciliDepo] = useState('');

  // Anlık depo + ürün + renk kırılımı (data.stok.depolar ve data.stok.groups üzerinden)
  const anlikStokListesi = useMemo(() => {
    const liste = [];
    const depolar = Array.isArray(data.stok?.depolar) ? data.stok.depolar : [];
    const groups = Array.isArray(data.stok?.groups) ? data.stok.groups : [];

    if (depolar.length > 0 && groups.length > 0) {
      depolar.forEach((d) => {
        const idStr = String(d.id);
        const depoAd = d.ad || d.depo || "Belirsiz Depo";

        groups.forEach((g) => {
          const grupDepoSeri = Number(g.depoSeri?.[idStr] || 0);
          if (grupDepoSeri <= 0) return;

          const renks = Array.isArray(g.renks) ? g.renks : [];
          const renkDepoDetayli = renks.filter((r) => Number(r.depoSeri?.[idStr] || 0) > 0);

          if (renkDepoDetayli.length > 0) {
            renkDepoDetayli.forEach((r) => {
              const rSeri = Number(r.depoSeri[idStr]) || 0;
              liste.push({
                id: `${depoAd}__${g.kod}__${r.renk}`,
                depo: depoAd,
                kod: g.kod || "-",
                urunAd: g.ad || "-",
                renk: r.renk || "-",
                toplamSeri: rSeri,
                cuvalSayisi: Number(r.cuval) || 0,
                kismiSeri: Number(r.kismi) || 0,
              });
            });
          } else if (renks.length > 0) {
            // Renk bazlı depoSeri yoksa grubun renk dağılımını ve toplam depo serisini göster
            renks.forEach((r) => {
              const rSeri = Number(r.seri) || 0;
              if (rSeri <= 0) return;
              liste.push({
                id: `${depoAd}__${g.kod}__${r.renk}`,
                depo: depoAd,
                kod: g.kod || "-",
                urunAd: g.ad || "-",
                renk: r.renk || "-",
                toplamSeri: depolar.length === 1 ? rSeri : Math.round((rSeri / (Number(g.seri) || 1)) * grupDepoSeri),
                cuvalSayisi: Number(r.cuval) || 0,
                kismiSeri: Number(r.kismi) || 0,
              });
            });
          } else {
            liste.push({
              id: `${depoAd}__${g.kod}__genel`,
              depo: depoAd,
              kod: g.kod || "-",
              urunAd: g.ad || "-",
              renk: "-",
              toplamSeri: grupDepoSeri,
              cuvalSayisi: Number(g.cuval) || 0,
              kismiSeri: Number(g.kismi) || 0,
            });
          }
        });
      });
    }

    return liste
      .filter((x) => x.toplamSeri > 0)
      .sort((a, b) => {
        if (a.depo !== b.depo) return a.depo.localeCompare(b.depo, "tr");
        if (a.kod !== b.kod) return a.kod.localeCompare(b.kod, "tr");
        return b.toplamSeri - a.toplamSeri;
      });
  }, [data.stok]);

  const filtrelenmisStok = useMemo(() => {
    if (!seciliDepo) return anlikStokListesi;
    return anlikStokListesi.filter((item) => item.depo === seciliDepo);
  }, [anlikStokListesi, seciliDepo]);

  const tumHareketler = useMemo(() => {
    const liste = [];

    (data.giden || []).forEach((g) => {
      const iso = g.tarih || '';
      liste.push({
        id: `giden-${g.id}`,
        tarih: iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10),
        saat: iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '',
        rawTarih: iso,
        tip: 'giden',
        tipLabel: 'Giden Mal',
        depo: typeof g.depo === 'object' ? (g.depo?.ad || '-') : (g.depo || '-'),
        urun: g.kod || '-',
        renk: g.renk || '-',
        toplamSeri: Number(g.seri) || 0,
        cuval: Number(g.cuvalAdedi ?? g.cuval_adedi ?? 0),
        not: g.ozet || '',
        durum: 'tamamlandi',
      });
    });

    (data.gorevler || []).forEach((gr) => {
      const iso = gr.tarih || gr.olusturma || '';
      const kalemler = Array.isArray(gr.kalemler) ? gr.kalemler : [];
      const ilk = kalemler[0] || {};
      liste.push({
        id: `gorev-${gr.id}`,
        tarih: iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10),
        saat: iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '',
        rawTarih: iso,
        tip: 'gorev',
        tipLabel: 'Görev / Talimat',
        depo: gr.hedefAd || '-',
        urun: kalemler.length > 1 ? `${ilk.kod || 'Ürün'} (+${kalemler.length - 1})` : (ilk.kod || '-'),
        renk: ilk.renk || '-',
        toplamSeri: Number(gr.toplamIstenen ?? 0),
        cuval: 0,
        not: gr.not || '',
        durum: gr.durum || 'bekliyor',
      });
    });

    (data.hareket || []).forEach((h) => {
      const iso = h.tarih || '';
      liste.push({
        id: `hrk-${h.id}`,
        tarih: iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10),
        saat: iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '',
        rawTarih: iso,
        tip: 'islem',
        tipLabel: h.tur || 'İşlem',
        depo: h.kullanici || '-',
        urun: h.kod || '-',
        renk: h.renk || '-',
        toplamSeri: 0,
        cuval: 0,
        not: h.aciklama || '',
        durum: 'tamamlandi',
      });
    });

    return liste.sort((a, b) => new Date(b.rawTarih || 0) - new Date(a.rawTarih || 0));
  }, [data.giden, data.gorevler, data.hareket]);

  const filteredHareketler = useMemo(() => {
    if (filterTip === 'tum') return tumHareketler;
    return tumHareketler.filter((h) => h.tip === filterTip);
  }, [tumHareketler, filterTip]);

  const stats = useMemo(() => {
    const giden = tumHareketler.filter((h) => h.tip === 'giden');
    const gorev = tumHareketler.filter((h) => h.tip === 'gorev');
    const stok = data.stok?.totals?.seri || 0;
    return {
      gorev: { count: gorev.length, seri: gorev.reduce((s, h) => s + h.toplamSeri, 0) },
      giden: { count: giden.length, seri: giden.reduce((s, h) => s + h.toplamSeri, 0) },
      islem: { count: (data.hareket || []).length },
      stok: { seri: stok },
    };
  }, [tumHareketler, data.stok, data.hareket]);

  const tipCards = useMemo(() => [
    { ...MUHASEBE_OZET_CARDS[0], title: 'Görevler', value: stats.gorev.seri, subtitle: `${stats.gorev.count} görev` },
    { ...MUHASEBE_OZET_CARDS[1], value: stats.giden.seri, subtitle: `${stats.giden.count} sevkiyat` },
    { ...MUHASEBE_OZET_CARDS[2], title: 'Son Hareketler', value: stats.islem.count, subtitle: 'Kayıtlı işlem' },
    { ...MUHASEBE_OZET_CARDS[3], value: stats.stok.seri, subtitle: 'Mevcut stok' },
  ], [stats]);

  const handleExport = useCallback(() => {
    if (activeTab === 'ozet') {
      const headers = ['Depo', 'Ürün Kodu', 'Ürün Adı', 'Renk', 'Toplam Seri', 'Tam Çuval', 'Kısmi Seri'];
      const rows = filtrelenmisStok.map((s) => [
        s.depo, s.kod, s.urunAd, s.renk, s.toplamSeri, s.cuvalSayisi, s.kismiSeri,
      ]);
      const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `muhasebe-anlik-stok-${new Date().toLocaleDateString('sv-SE')}.csv`;
      link.click();
      return;
    }

    const headers = ['Tarih', 'Saat', 'Tip', 'Depo/Kaynak', 'Ürün', 'Renk', 'Seri', 'Çuval', 'Not'];
    const rows = filteredHareketler.map((h) => [
      h.tarih, h.saat, h.tipLabel, h.depo, h.urun, h.renk, h.toplamSeri, h.cuval, h.not,
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `muhasebe-hareketler-${new Date().toLocaleDateString('sv-SE')}.csv`;
    link.click();
  }, [activeTab, filtrelenmisStok, filteredHareketler]);

  return (
    <div className="min-h-screen bg-bg pb-10 w-full max-w-full overflow-x-hidden">
      <PageHeader
        title={activeTab === 'ozet' ? 'Muhasebe — Anlık Depo & Stok Özeti' : 'Muhasebe Paneli'}
        subtitle={activeTab === 'ozet' ? 'Depo bazlı ürün, renk ve seri dağılımı' : 'Stok özeti, sevkiyatlar ve işlem hareketleri'}
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'CSV Dışa Aktar', onClick: handleExport, variant: 'ghost', icon: 'download' },
        ]}
        tabs={activeTab === 'ozet' ? [] : [
          { id: 'tum', label: 'Tümü', count: tumHareketler.length },
          { id: 'giden', label: 'Giden', count: stats.giden.count },
          { id: 'gorev', label: 'Görevler', count: stats.gorev.count },
          { id: 'islem', label: 'Loglar', count: stats.islem.count },
        ]}
        activeTab={filterTip}
        onTabChange={setFilterTip}
      />

      <main className="mx-auto max-w-7xl w-full overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">
        <StatCards cards={tipCards} columns={4} className="mb-6" />

        {activeTab === 'ozet' ? (
          <div className="space-y-6">
            {data.ozet?.depolar && (
              <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setSeciliDepo('')}
                  className={`card p-4 text-left transition-all ${
                    seciliDepo === '' ? 'border-primary ring-1 ring-primary bg-primary-soft/20' : 'hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-ink">Tüm Depolar</h3>
                    {seciliDepo === '' && <Badge variant="primary" size="sm">Seçili</Badge>}
                  </div>
                  <p className="text-sm text-ink-muted mt-1">
                    {data.stok?.totals?.seri || 0} seri · {data.stok?.totals?.cuval || 0} çuval
                  </p>
                </button>

                {data.ozet.depolar.map((d, i) => {
                  const aktif = seciliDepo === d.depo;
                  return (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setSeciliDepo(aktif ? '' : d.depo)}
                      className={`card p-4 text-left transition-all ${
                        aktif ? 'border-primary ring-1 ring-primary bg-primary-soft/20' : 'hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-ink truncate">{d.depo}</h3>
                        {aktif && <Badge variant="primary" size="sm">Seçili</Badge>}
                      </div>
                      <p className="text-sm text-ink-muted mt-1">{d.seri} seri · {d.cuval} çuval</p>
                    </button>
                  );
                })}
              </div>
            )}

            <section className="card p-0 min-w-0 max-w-full overflow-hidden" aria-labelledby="anlik-stok-title">
              <div className="border-b border-border px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="anlik-stok-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                    Anlık Stok Dağılımı — {seciliDepo || 'Tüm Depolar'} ({filtrelenmisStok.length} kalem)
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Hangi depoda hangi üründen ve renkten kaç seri bulunduğunu gösterir
                  </p>
                </div>
                {seciliDepo && (
                  <button
                    type="button"
                    onClick={() => setSeciliDepo('')}
                    className="btn-ghost btn-sm text-xs"
                  >
                    Filtreyi Temizle
                  </button>
                )}
              </div>

              <DataTable
                data={filtrelenmisStok}
                columns={[
                  {
                    key: 'depo',
                    header: 'Depo',
                    className: 'min-w-[140px]',
                    render: (v) => <DepoBadge depoAdi={v} />,
                  },
                  {
                    key: 'kod',
                    header: 'Ürün Kodu',
                    className: 'min-w-[110px] font-semibold text-ink',
                  },
                  {
                    key: 'urunAd',
                    header: 'Ürün Adı',
                    className: 'min-w-[170px] text-ink',
                    render: (v) => v || '-',
                  },
                  {
                    key: 'renk',
                    header: 'Renk',
                    className: 'min-w-[110px]',
                    render: (v) => v && v !== '-' ? (
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium"
                        style={{ background: swatch(v).bg, color: swatch(v).fg }}
                      >
                        {v}
                      </span>
                    ) : '-',
                  },
                  {
                    key: 'toplamSeri',
                    header: 'Mevcut Seri',
                    className: 'tabular-nums text-right min-w-[100px] font-bold text-primary',
                    render: (v) => `${v} seri`,
                  },
                  {
                    key: 'cuvalSayisi',
                    header: 'Tam Çuval',
                    className: 'tabular-nums text-right min-w-[90px]',
                    render: (v) => (v > 0 ? `${v} çuval` : '-'),
                  },
                  {
                    key: 'kismiSeri',
                    header: 'Kısmi Seri',
                    className: 'tabular-nums text-right min-w-[90px] text-warning',
                    render: (v) => (v > 0 ? `${v} seri` : '-'),
                  },
                ]}
                pageSize={25}
                sortable
                filterable
                emptyMessage="Seçili depoda aktif stok bulunamadı"
              />
            </section>
          </div>
        ) : (
          <section className="card p-0 min-w-0 max-w-full overflow-hidden" aria-labelledby="hareket-tablo-title">
            <div className="border-b border-border px-5 py-4 flex items-center justify-between">
              <h2 id="hareket-tablo-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                Hareket Listesi ({filteredHareketler.length})
              </h2>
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
                  render: (v, row) => <Badge variant={v === 'giden' ? 'outline-primary' : 'outline-accent'} size="sm">{row.tipLabel}</Badge>,
                },
                { key: 'depo', header: 'Depo / Kaynak', className: 'min-w-[130px]' },
                { key: 'urun', header: 'Ürün', className: 'min-w-[120px] font-semibold' },
                {
                  key: 'renk',
                  header: 'Renk',
                  className: 'min-w-[90px]',
                  render: (v) => v && v !== '-' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                          style={{ background: swatch(v).bg, color: swatch(v).fg }}>
                      {v}
                    </span>
                  ) : '-',
                },
                { key: 'toplamSeri', header: 'Seri', className: 'tabular-nums text-right min-w-[80px] font-medium text-primary' },
                { key: 'cuval', header: 'Çuval', className: 'tabular-nums text-right min-w-[70px]' },
                { key: 'not', header: 'Açıklama / Not', className: 'min-w-[180px] text-ink-muted' },
                { key: 'durum', header: 'Durum', width: '110px', render: (v) => <DurumBadge durum={v} size="sm" /> },
              ]}
              pageSize={20}
              sortable
              filterable
              emptyMessage="Kayıt bulunamadı"
            />
          </section>
        )}
      </main>
    </div>
  );
}

export default MuhasebePanelSayfa;
