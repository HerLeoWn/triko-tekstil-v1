import { useMemo, useState, useCallback, useEffect } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { Badge, DurumBadge } from '../components/ui/Badge';
import { swatch } from '../renk.js';
import SlideOver from '../components/ui/SlideOver.jsx';

function FasoncuPanelSayfa({ activeTab: propTab, onTabChange }) {
  const { data, refresh: trikoRefresh, run } = useTriko({ fasoncu: true });
  const [bildirimFormOpen, setBildirimFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(propTab || 'bildirimler');
  const [durumFiltre, setDurumFiltre] = useState('bekleyen');

  useEffect(() => {
    if (propTab && propTab !== activeTab) setActiveTab(propTab);
  }, [propTab]);

  const handleTabSelect = (t) => {
    setActiveTab(t);
    onTabChange?.(t);
  };

  // Gelen mal bildirimleri (/api/fasoncu/gelen-mallar)
  const bildirimler = useMemo(() => {
    return (data.gelen || []).map((g) => {
      const iso = g.tarih || '';
      const tarih = iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10);
      const saat = iso.includes('T') ? iso.split('T')[1].slice(0, 5) : '';
      const kalemler = Array.isArray(g.kalemler) ? g.kalemler : [];
      const ilk = kalemler[0] || {};
      return {
        id: g.id,
        tarih: tarih || '-',
        saat,
        rawTarih: iso,
        durum: g.durum || 'bekliyor',
        urunKod: kalemler.length > 1
          ? `${ilk.urunKod || ilk.urun_kod || ilk.kod || '-'} (+${kalemler.length - 1})`
          : (ilk.urunKod || ilk.urun_kod || ilk.kod || '-'),
        modelAd: kalemler.length > 1
          ? kalemler.map((k) => k.urunAd || k.urun_ad || k.ad).filter(Boolean).join(', ') || '-'
          : (ilk.urunAd || ilk.urun_ad || ilk.ad || '-'),
        renk: kalemler.length > 1 ? `${kalemler.length} renk` : (ilk.renk || '-'),
        not: g.not ?? g.not_metni ?? '',
      };
    }).sort((a, b) => new Date(b.rawTarih || 0) - new Date(a.rawTarih || 0));
  }, [data.gelen]);

  const bekleyenBildirimler = useMemo(() => bildirimler.filter((b) => b.durum === 'bekliyor'), [bildirimler]);
  const onaylananBildirimler = useMemo(() => bildirimler.filter((b) => b.durum !== 'bekliyor'), [bildirimler]);
  const gosterilenBildirimler = durumFiltre === 'bekleyen' ? bekleyenBildirimler : onaylananBildirimler;

  const rotalar = useMemo(() => Array.isArray(data.fasoncu_rotalar) ? data.fasoncu_rotalar : [], [data.fasoncu_rotalar]);

  const islemler = useMemo(() => {
    return (data.fason_islemler || []).map((it) => {
      const iso = it.tarih || '';
      const tarih = iso.includes('T') ? iso.split('T')[0] : iso.slice(0, 10);
      const kalemler = Array.isArray(it.kalemler) ? it.kalemler : [];
      const ilk = kalemler[0] || {};
      return {
        id: it.id,
        tarih: tarih || '-',
        tip: it.tip || 'teslim',
        durum: it.durum || 'bekliyor',
        depo: it.depo || '-',
        hedef: it.hedef || it.hedefDis || '-',
        urun: ilk.kod || ilk.urunAd || '-',
        toplamSeri: kalemler.reduce((s, k) => s + Number(k.toplamSeri ?? 0), 0),
        cuval: kalemler.reduce((s, k) => s + Number(k.cuval ?? 0), 0),
        not: it.not || '',
      };
    });
  }, [data.fason_islemler]);

  const bildirimStats = useMemo(() => ({
    bekleyen: bekleyenBildirimler.length,
    onaylanan: onaylananBildirimler.length,
    toplam: bildirimler.length,
  }), [bekleyenBildirimler, onaylananBildirimler, bildirimler]);

  const handleBildirimSubmit = useCallback(async (payload) => {
    try {
      await run('bildirGelenMal', payload);
      setBildirimFormOpen(false);
    } catch (e) {
      alert(e.message);
    }
  }, [run]);

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Fasoncu Paneli"
        subtitle="Gelen mal bildirimleri, rotasyonlar ve depo işlemleri"
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'Yeni Bildirim', onClick: () => setBildirimFormOpen(true), variant: 'primary', icon: 'plus' },
        ]}
        tabs={[
          { id: 'bildirimler', label: 'Bildirimler', icon: 'list', count: bildirimler.length },
          { id: 'rotasyonlar', label: 'Rotasyonlar', icon: 'repeat', count: rotalar.length },
          { id: 'konum', label: 'Depo İşlemleri & Konum', icon: 'map-pin', count: islemler.length },
        ]}
        activeTab={activeTab}
        onTabChange={handleTabSelect}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'bildirimler' && (
          <>
            <div className="grid gap-4 sm:grid-cols-3 mb-6">
              <div className="card p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Bekleyen Onay</p>
                <p className="mt-1 text-2xl font-semibold text-warning tabular-nums">{bildirimStats.bekleyen}</p>
              </div>
              <div className="card p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Onaylanan / Geçmiş</p>
                <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{bildirimStats.onaylanan}</p>
              </div>
              <div className="card p-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Bildirim</p>
                <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{bildirimStats.toplam}</p>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="border-b border-border flex overflow-x-auto">
                {[
                  { id: 'bekleyen', label: 'Onay Bekleyen', count: bildirimStats.bekleyen, variant: 'warning' },
                  { id: 'onaylanan', label: 'Onaylanan / Geçmiş', count: bildirimStats.onaylanan, variant: 'success' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setDurumFiltre(tab.id)}
                    className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors flex items-center gap-2 ${
                      durumFiltre === tab.id ? 'border-accent text-accent' : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                    <Badge variant={tab.variant} size="sm">{tab.count}</Badge>
                  </button>
                ))}
              </div>

              <DataTable
                data={gosterilenBildirimler}
                columns={[
                  { key: 'tarih', header: 'Tarih', className: 'min-w-[110px] whitespace-nowrap' },
                  { key: 'saat', header: 'Saat', className: 'min-w-[70px] whitespace-nowrap text-ink-muted' },
                  { key: 'durum', header: 'Durum', className: 'min-w-[110px]', render: (v) => <DurumBadge durum={v} size="sm" /> },
                  { key: 'urunKod', header: 'Ürün Kodu', className: 'min-w-[120px] font-semibold' },
                  { key: 'modelAd', header: 'Model Adı', className: 'min-w-[170px]' },
                  {
                    key: 'renk',
                    header: 'Renk',
                    className: 'min-w-[100px]',
                    render: (v) => v && v !== '-' && !v.includes('renk') ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium"
                            style={{ background: swatch(v).bg, color: swatch(v).fg }}>
                        {v}
                      </span>
                    ) : v,
                  },
                  { key: 'not', header: 'Not', className: 'min-w-[150px] truncate max-w-[300px] text-ink-muted' },
                ]}
                pageSize={10}
                sortable
                filterable
                emptyMessage={durumFiltre === 'bekleyen' ? 'Bekleyen bildiriminiz yok' : 'Onaylanan bildiriminiz yok'}
              />
            </div>
          </>
        )}

        {activeTab === 'rotasyonlar' && (
          <div className="card p-0">
            <DataTable
              data={rotalar}
              columns={[
                { key: 'ad', header: 'Rota Adı', className: 'font-semibold min-w-[160px]' },
                {
                  key: 'duraklar',
                  header: 'Duraklar',
                  className: 'min-w-[220px]',
                  render: (v) => Array.isArray(v) ? v.join(' → ') : (v || '-'),
                },
                { key: 'durum', header: 'Durum', render: (v) => <DurumBadge durum={v || 'aktif'} size="sm" /> },
                { key: 'sonZiyaretGun', header: 'Son Ziyaret', className: 'text-ink-muted' },
              ]}
              pageSize={15}
              sortable
              filterable
              emptyMessage="Tanımlı rotasyon kaydı yok"
            />
          </div>
        )}

        {activeTab === 'konum' && (
          <div className="space-y-4">
            {data.depo_konum && (() => {
              const k = typeof data.depo_konum === 'string' ? JSON.parse(data.depo_konum) : data.depo_konum;
              const tarihStr = k?.tarih ? new Date(k.tarih).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '';
              const mapsUrl = k?.lat && k?.lng ? `https://www.google.com/maps?q=${k.lat},${k.lng}` : null;
              return (
                <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Ana Depo Konumu</p>
                    <p className="font-medium text-ink mt-1">
                      {k?.lat && k?.lng ? `${Number(k.lat).toFixed(5)}, ${Number(k.lng).toFixed(5)}` : 'Konum bilgisi mevcut'}
                      {tarihStr && <span className="ml-2 text-xs font-normal text-ink-muted">· Güncelleme: {tarihStr}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {mapsUrl && (
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">
                        Haritada Aç ↗
                      </a>
                    )}
                    <Badge variant="depo" size="sm">Depo</Badge>
                  </div>
                </div>
              );
            })()}
            <div className="card p-0">
              <DataTable
                data={islemler}
                columns={[
                  { key: 'tarih', header: 'Tarih', className: 'min-w-[110px]' },
                  { key: 'tip', header: 'İşlem', render: (v) => <Badge variant={v === 'alim' ? 'outline-primary' : 'outline-accent'} size="sm">{v === 'alim' ? 'Alım' : 'Teslim'}</Badge> },
                  { key: 'durum', header: 'Durum', render: (v) => <DurumBadge durum={v} size="sm" /> },
                  { key: 'depo', header: 'Kaynak Depo' },
                  { key: 'hedef', header: 'Hedef' },
                  { key: 'urun', header: 'Ürün', className: 'font-semibold' },
                  { key: 'toplamSeri', header: 'Seri', className: 'tabular-nums text-right font-medium text-primary' },
                  { key: 'cuval', header: 'Çuval', className: 'tabular-nums text-right' },
                  { key: 'not', header: 'Not', className: 'text-ink-muted' },
                ]}
                pageSize={15}
                sortable
                filterable
                emptyMessage="Depo alım/teslim kaydı yok"
              />
            </div>
          </div>
        )}

        <SlideOver
          isOpen={bildirimFormOpen}
          onClose={() => setBildirimFormOpen(false)}
          title="Yeni Gelen Mal Bildirimi"
          width="500px"
          footer={
            <div className="flex w-full justify-end gap-3">
              <button type="button" onClick={() => setBildirimFormOpen(false)} className="btn-ghost">İptal</button>
              <button type="submit" form="bildirim-form" className="btn">Gönder</button>
            </div>
          }
        >
          <form
            id="bildirim-form"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              handleBildirimSubmit({
                not: document.getElementById('bildirim-not').value.trim(),
                kalemler: [{
                  urunKod: document.getElementById('bildirim-urun-kod').value.trim(),
                  urunAd: document.getElementById('bildirim-urun-ad').value.trim(),
                  renk: document.getElementById('bildirim-renk').value.trim(),
                  cuval: 0,
                  toplam: 0,
                }],
              });
            }}
          >
            <div className="input-group">
              <label htmlFor="bildirim-urun-kod" className="label">Ürün Kodu *</label>
              <input id="bildirim-urun-kod" type="text" className="inp" required placeholder="Örn: 1900" />
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-urun-ad" className="label">Model Adı *</label>
              <input id="bildirim-urun-ad" type="text" className="inp" required placeholder="Örn: Selanik Kazak" />
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-renk" className="label">Renk *</label>
              <input id="bildirim-renk" type="text" className="inp" required placeholder="Örn: Siyah" />
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-not" className="label">Not (isteğe bağlı)</label>
              <textarea id="bildirim-not" className="inp min-h-[80px]" rows={3} placeholder="Varsa ek açıklama..." />
            </div>
          </form>
        </SlideOver>
      </main>
    </div>
  );
}

export default FasoncuPanelSayfa;
