import { useMemo, useState, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { StatCards, MUHASEBE_OZET_CARDS } from '../components/ui/StatCards.jsx';
import { Badge, DurumBadge, RolBadge } from '../components/ui/Badge';
import { Empty } from '../components/ui/Empty.jsx';
import { swatch } from '../renk.js';
import SlideOver from '../components/ui/SlideOver.jsx';

function FasoncuPanelSayfa({ kullanici, onCikis, refresh }) {
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ fasoncu: true });
  const [bildirimFormOpen, setBildirimFormOpen] = useState(false);
  const [editingBildirim, setEditingBildirim] = useState(null);
  const [activeTab, setActiveTab] = useState('bildirimler'); // 'bildirimler' | 'rotasyonlar' | 'konum'

  // Section 1: Bildirimler (Pending/Completed)
  const bildirimler = useMemo(() => {
    return (data.fason_hareketleri || []).map((h) => ({
      id: h.id,
      tarih: h.tarih,
      saat: h.saat,
      depo: h.depo?.ad || '-',
      urun: h.urun?.kod || '-',
      urunAd: h.urun?.ad || '-',
      renk: h.renk || '-',
      seri: h.seri,
      cuval: h.cuval,
      kismi: h.kismi,
      toplamSeri: (h.cuval || 0) * (h.seri || 0) + (h.kismi || 0),
      not: h.not,
      durum: h.durum || 'bekliyor',
      createdAt: h.created_at,
    })).sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
  }, [data.fason_hareketleri]);

  const bekleyenBildirimler = useMemo(() => bildirimler.filter(b => b.durum === 'bekliyor'), [bildirimler]);
  const onaylananBildirimler = useMemo(() => bildirimler.filter(b => b.durum === 'onaylandi'), [bildirimler]);

  // Section 2: Rotasyonlar (Incoming/Outgoing movements)
  const rotasyonlar = useMemo(() => {
    // Combine giden (outgoing to fasoncu) and gelen (incoming from fasoncu)
    const giden = (data.giden || []).filter(g => g.fasoncu_id === kullanici?.id).map(g => ({
      ...g,
      tip: 'giden',
      label: 'Depoya Gitti',
      icon: 'truck',
    }));
    const gelen = (data.gelen || []).filter(g => g.fasoncu_id === kullanici?.id).map(g => ({
      ...g,
      tip: 'gelen',
      label: 'Depodan Geldi',
      icon: 'package',
    }));
    return [...giden, ...gelen].sort((a, b) => new Date(b.tarih) - new Date(a.tarih));
  }, [data.giden, data.gelen, kullanici?.id]);

  // Section 3: Konum (Where is my stuff?)
  const konumBilgisi = useMemo(() => {
    // Current location of fasoncu's materials
    const lokasyonlar = {};

    // Items at fasoncu (approved gelen not yet returned)
    (data.gelen || []).filter(g => g.fasoncu_id === kullanici?.id && g.durum === 'onaylandi').forEach(g => {
      const key = `${g.urun?.kod}-${g.renk}`;
      if (!lokasyonlar[key]) lokasyonlar[key] = { urun: g.urun?.kod, urunAd: g.urun?.ad, renk: g.renk, depo: 'Fasoncu Şubesinde', seri: 0, cuval: 0, detaylar: [] };
      lokasyonlar[key].seri += (g.cuval || 0) * (g.seri || 0) + (g.kismi || 0);
      lokasyonlar[key].cuval += g.cuval || 0;
      lokasyonlar[key].detaylar.push({ tarih: g.tarih, miktar: (g.cuval || 0) * (g.seri || 0) + (g.kismi || 0), tip: 'Geldi' });
    });

    // Items sent to fasoncu (giden not yet returned as gelen)
    (data.giden || []).filter(g => g.fasoncu_id === kullanici?.id).forEach(g => {
      const key = `${g.urun?.kod}-${g.renk}`;
      if (!lokasyonlar[key]) lokasyonlar[key] = { urun: g.urun?.kod, urunAd: g.urun?.ad, renk: g.renk, depo: g.depo?.ad || 'Bilinmiyor', seri: 0, cuval: 0, detaylar: [] };
      lokasyonlar[key].seri += (g.cuval || 0) * (g.seri || 0) + (g.kismi || 0);
      lokasyonlar[key].cuval += g.cuval || 0;
      lokasyonlar[key].detaylar.push({ tarih: g.tarih, miktar: (g.cuval || 0) * (g.seri || 0) + (g.kismi || 0), tip: 'Gitti' });
    });

    return Object.values(lokasyonlar);
  }, [data.gelen, data.giden, kullanici?.id]);

  // Stats
  const bildirimStats = useMemo(() => ({
    bekleyen: bekleyenBildirimler.length,
    onaylanan: onaylananBildirimler.length,
    toplamSeri: bildirimler.reduce((s, b) => s + b.toplamSeri, 0),
  }), [bekleyenBildirimler, onaylananBildirimler, bildirimler]);

  const rotasyonStats = useMemo(() => ({
    giden: rotasyonlar.filter(r => r.tip === 'giden').length,
    gelen: rotasyonlar.filter(r => r.tip === 'gelen').length,
    toplamSeri: rotasyonlar.reduce((s, r) => s + ((r.cuval || 0) * (r.seri || 0) + (r.kismi || 0)), 0),
  }), [rotasyonlar]);

  const konumStats = useMemo(() => ({
    toplamUrun: konumBilgisi.length,
    toplamSeri: konumBilgisi.reduce((s, k) => s + k.seri, 0),
    fasoncuBasinda: konumBilgisi.filter(k => k.depo === 'Fasoncu Şubesinde').length,
  }), [konumBilgisi]);

  const handleNewBildirim = useCallback(() => {
    setEditingBildirim(null);
    setBildirimFormOpen(true);
  }, []);

  const handleBildirimSubmit = useCallback(async (payload) => {
    try {
      if (editingBildirim) {
        await run('guncelleFasonHareket', { ...payload, id: editingBildirim.id });
      } else {
        await run('bildirGelenMal', payload);
      }
      setBildirimFormOpen(false);
    } catch (e) {
      alert(e.message);
    }
  }, [editingBildirim, run]);

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Fasoncu Paneli"
        subtitle="Bildirimleriniz, rotasyonlar ve mal konumları"
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'Yeni Bildirim', onClick: handleNewBildirim, variant: 'primary', icon: 'plus', shortcut: 'N B' },
        ]}
        search={{
          placeholder: 'Ürün, renk, depo ara...',
          onChange: () => {},
        }}
        tabs={[
          { id: 'bildirimler', label: 'Bildirimler', icon: 'list', count: bildirimler.length },
          { id: 'rotasyonlar', label: 'Rotasyonlar', icon: 'repeat', count: rotasyonlar.length },
          { id: 'konum', label: 'Mal Konumu', icon: 'map-pin', count: konumBilgisi.length },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Section 1: Bildirimler */}
        {activeTab === 'bildirimler' && (
          <>
            {/* Stats */}
            <div className="grid gap-4 sm:grid-cols-3 mb-6">
              <div className="card p-4 border-l-4 border-warning">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Bekleyen Onay</p>
                <p className="mt-1 text-2xl font-semibold text-warning tabular-nums">{bildirimStats.bekleyen}</p>
              </div>
              <div className="card p-4 border-l-4 border-success">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Onaylanan</p>
                <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{bildirimStats.onaylanan}</p>
              </div>
              <div className="card p-4 border-l-4 border-primary">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Seri</p>
                <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{bildirimStats.toplamSeri}</p>
              </div>
            </div>

            {/* Tabs for pending/approved */}
            <div className="card overflow-hidden">
              <div className="border-b border-border flex overflow-x-auto">
                {[
                  { id: 'bekleyen', label: 'Onay Bekleyen', count: bildirimStats.bekleyen, variant: 'warning' },
                  { id: 'onaylanan', label: 'Onaylanan', count: bildirimStats.onaylanan, variant: 'success' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {}}
                    className={`px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors flex items-center gap-2 ${
                      true ? `border-${tab.variant} text-${tab.variant}` : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                    <Badge variant={tab.variant} size="sm">{tab.count}</Badge>
                  </button>
                ))}
              </div>

              <DataTable
                data={bekleyenBildirimler.length > 0 ? bekleyenBildirimler : onaylananBildirimler}
                columns={[
                  { key: 'tarih', header: 'Tarih', className: 'min-w-[110px] whitespace-nowrap' },
                  { key: 'saat', header: 'Saat', className: 'min-w-[70px] whitespace-nowrap text-ink-muted' },
                  {
                    key: 'durum',
                    header: 'Durum',
                    className: 'min-w-[110px]',
                    render: (v) => <DurumBadge durum={v} size="sm" />,
                  },
                  { key: 'depo', header: 'Depo', className: 'min-w-[140px]', render: (v) => <Badge variant="depo" size="sm">{v}</Badge> },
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
                  { key: 'not', header: 'Not', className: 'min-w-[150px] truncate max-w-[300px] text-ink-muted' },
                ]}
                pageSize={10}
                sortable
                filterable
                striped
                hoverable
                emptyMessage={bekleyenBildirimler.length > 0 ? 'Bekleyen bildiriminiz yok' : 'Onaylanan bildiriminiz yok'}
                virtualized
                rowHeight={52}
              />
            </div>
          </>
        )}

        {/* Section 2: Rotasyonlar */}
        {activeTab === 'rotasyonlar' && (
          <>
            {/* Stats */}
            <div className="grid gap-4 sm:grid-cols-3 mb-6">
              <div className="card p-4 border-l-4 border-primary">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Giden (Depoya)</p>
                <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{rotasyonStats.giden}</p>
              </div>
              <div className="card p-4 border-l-4 border-accent">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Gelen (Depodan)</p>
                <p className="mt-1 text-2xl font-semibold text-accent tabular-nums">{rotasyonStats.gelen}</p>
              </div>
              <div className="card p-4 border-l-4 border-success">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Seri</p>
                <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{rotasyonStats.toplamSeri}</p>
              </div>
            </div>

            <div className="card p-0">
              <DataTable
                data={rotasyonlar}
                columns={[
                  { key: 'tarih', header: 'Tarih', className: 'min-w-[110px] whitespace-nowrap' },
                  { key: 'saat', header: 'Saat', className: 'min-w-[70px] whitespace-nowrap text-ink-muted' },
                  {
                    key: 'tip',
                    header: 'Yön',
                    className: 'min-w-[120px]',
                    render: (v, row) => (
                      <Badge variant={v === 'giden' ? 'outline-primary' : 'outline-accent'} icon size="sm">
                        {v === 'giden' ? 'Depoya Gitti' : 'Depodan Geldi'}
                      </Badge>
                    ),
                  },
                  { key: 'depo', header: 'Depo', className: 'min-w-[140px]', render: (v) => <Badge variant="depo" size="sm">{v}</Badge> },
                  { key: 'urun', header: 'Ürün', className: 'min-w-[120px] font-semibold' },
                  { key: 'renk', header: 'Renk', className: 'min-w-[80px]',
                    render: (v) => v !== '-' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                            style={{ background: swatch(v).bg, color: swatch(v).fg }}>
                        {v}
                      </span>
                    ) : '-'
                  },
                  { key: 'toplamSeri', header: 'Seri', className: 'tabular-nums text-right min-w-[80px] font-medium' },
                  { key: 'cuval', header: 'Çuval', className: 'tabular-nums text-right min-w-[70px]' },
                  { key: 'kismi', header: 'Kısmi', className: 'tabular-nums text-right min-w-[70px] text-warning',
                    render: (v) => v > 0 ? <span className="font-medium">{v}</span> : '-' },
                  { key: 'not', header: 'Not', className: 'min-w-[150px] truncate max-w-[300px] text-ink-muted' },
                ]}
                pageSize={15}
                sortable
                filterable
                striped
                hoverable
                emptyMessage="Rotasyon kaydı yok"
                virtualized
                rowHeight={52}
              />
            </div>
          </>
        )}

        {/* Section 3: Konum - Mal Konumu */}
        {activeTab === 'konum' && (
          <>
            {/* Stats */}
            <div className="grid gap-4 sm:grid-cols-3 mb-6">
              <div className="card p-4 border-l-4 border-primary">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Ürün Çeşidi</p>
                <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{konumStats.toplamUrun}</p>
              </div>
              <div className="card p-4 border-l-4 border-success">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam Seri (Sizde)</p>
                <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{konumStats.toplamSeri}</p>
              </div>
              <div className="card p-4 border-l-4 border-accent">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Fasoncu Şubesinde</p>
                <p className="mt-1 text-2xl font-semibold text-accent tabular-nums">{konumStats.fasoncuBasinda}</p>
              </div>
            </div>

            {/* Location Cards */}
            <div className="card p-0">
              {konumBilgisi.length > 0 ? (
                <div className="divide-y divide-border/50">
                  {konumBilgisi.map((k) => (
                    <div key={`${k.urun}-${k.renk}`} className="p-5 hover:bg-surface/50 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary shrink-0">
                            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-ink truncate">{k.urun} <span className="font-normal text-ink-muted">({k.urunAd})</span></h3>
                            <div className="flex items-center gap-3 mt-1 text-sm">
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium"
                                    style={{ background: swatch(k.renk).bg, color: swatch(k.renk).fg }}>
                                {k.renk}
                              </span>
                              <Badge variant={k.depo === 'Fasoncu Şubesinde' ? 'success' : 'depo'} size="sm">{k.depo}</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-6 shrink-0 text-right sm:text-left">
                          <div>
                            <p className="text-[11px] text-ink-muted">Toplam Seri</p>
                            <p className="font-bold text-xl text-primary tabular-nums">{k.seri}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-ink-muted">Tam Çuval</p>
                            <p className="font-bold text-xl text-accent tabular-nums">{k.cuval}</p>
                          </div>
                        </div>
                      </div>

                      {/* Movement History */}
                      {k.detaylar.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-border">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle mb-2">Hareket Geçmişi</p>
                          <div className="flex flex-wrap gap-2">
                            {k.detaylar.slice(-5).map((d, idx) => (
                              <Badge
                                key={idx}
                                variant={d.tip === 'Geldi' ? 'outline-success' : 'outline-primary'}
                                size="sm"
                                className="gap-1"
                              >
                                <span className="text-[10px]">{d.tarih}</span>
                                <span className="font-medium">{d.tip}</span>
                                <span className="tabular-nums">{d.miktar} seri</span>
                              </Badge>
                            ))}
                            {k.detaylar.length > 5 && (
                              <Badge variant="outline" size="sm">+{k.detaylar.length - 5} daha</Badge>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <Empty text="Şubenizde mal bulunmuyor" className="py-16" />
              )}
            </div>
          </>
        )}

        {/* Bildirim Form SlideOver */}
        <SlideOver
          isOpen={bildirimFormOpen}
          onClose={() => { setBildirimFormOpen(false); setEditingBildirim(null); }}
          title={editingBildirim ? 'Bildirim Düzenle' : 'Yeni Gelen Mal Bildirimi'}
          width="600px"
          footer={
            <div className="flex w-full justify-end gap-3">
              <button type="button" onClick={() => { setBildirimFormOpen(false); setEditingBildirim(null); }} className="btn-ghost">İptal</button>
              <button type="submit" form="bildirim-form" className="btn">Kaydet</button>
            </div>
          }
        >
          <form id="bildirim-form" className="space-y-4" onSubmit={(e) => {
    e.preventDefault();
    handleBildirimSubmit({
      tarih: document.getElementById("bildirim-tarih").value,
      saat: document.getElementById("bildirim-saat").value,
      depoId: Number(document.getElementById("bildirim-depo").value),
      urunId: Number(document.getElementById("bildirim-urun").value),
      seri: Number(document.getElementById("bildirim-seri").value || 0),
      cuval: Number(document.getElementById("bildirim-cuval").value || 0),
      kismi: Number(document.getElementById("bildirim-kismi").value || 0),
      not: document.getElementById("bildirim-not").value.trim(),
    });
  }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="input-group">
                <label htmlFor="bildirim-tarih" className="label">Tarih *</label>
                <input id="bildirim-tarih" type="date" className="inp" required defaultValue={new Date().toISOString().split('T')[0]} />
              </div>
              <div className="input-group">
                <label htmlFor="bildirim-saat" className="label">Saat *</label>
                <input id="bildirim-saat" type="time" className="inp" required defaultValue={new Date().toTimeString().slice(0, 5)} />
              </div>
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-depo" className="label">Depo *</label>
              <select id="bildirim-depo" className="inp" required>
                <option value="">Depo seçiniz...</option>
                {(data.depolar || []).map(d => <option key={d.id} value={d.id}>{d.ad}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-urun" className="label">Ürün *</label>
              <select id="bildirim-urun" className="inp" required>
                <option value="">Ürün seçiniz...</option>
                {(data.urunler || []).map(u => <option key={u.id} value={u.id}>{u.kod} - {u.ad} ({u.renk})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="input-group">
                <label htmlFor="bildirim-seri" className="label">Seri/Çv *</label>
                <input id="bildirim-seri" type="number" min="0" className="inp text-center" defaultValue={0} />
              </div>
              <div className="input-group">
                <label htmlFor="bildirim-cuval" className="label">Çuval *</label>
                <input id="bildirim-cuval" type="number" min="0" className="inp text-center" defaultValue={0} />
              </div>
              <div className="input-group">
                <label htmlFor="bildirim-kismi" className="label">Kısmi</label>
                <input id="bildirim-kismi" type="number" min="0" className="inp text-center" defaultValue={0} />
              </div>
            </div>
            <div className="input-group">
              <label htmlFor="bildirim-not" className="label">Not</label>
              <textarea id="bildirim-not" className="inp min-h-[80px]" rows={3} placeholder="İsteğe bağlı not..." />
            </div>
          </form>
        </SlideOver>
      </main>
    </div>
  );
}

export default FasoncuPanelSayfa;