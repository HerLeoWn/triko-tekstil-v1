import { useMemo, useState, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { Badge, RolBadge, DurumBadge } from '../components/ui/Badge';
import { Empty } from '../components/ui/Empty.jsx';
import SlideOver from '../components/ui/SlideOver.jsx';

function KullanicilarSayfa({ kullanici, onCikis, refresh }) {
  const { data, canli, refresh: trikoRefresh, run } = useTriko({ yonetici: true });
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'

  const kullanicilar = useMemo(() => {
    return (data.kullanicilar || []).map((k) => ({
      id: k.id,
      ad: k.ad,
      email: k.email,
      rol: k.rol,
      aktif: k.aktif !== false,
      depo: k.depo?.ad || '-',
      depoId: k.depo_id,
      sonGiris: k.son_giris,
      createdAt: k.created_at,
    })).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  }, [data.kullanicilar]);

  const stats = useMemo(() => ({
    toplam: kullanicilar.length,
    aktif: kullanicilar.filter(k => k.aktif).length,
    yonetici: kullanicilar.filter(k => k.rol === 'yonetici').length,
    fasoncu: kullanicilar.filter(k => k.rol === 'fasoncu').length,
    muhasebe: kullanicilar.filter(k => k.rol === 'muhasebe').length,
  }), [kullanicilar]);

  const handleNewUser = useCallback(() => {
    setEditingUser(null);
    setUserFormOpen(true);
  }, []);

  const handleEditUser = useCallback((user) => {
    setEditingUser(user);
    setUserFormOpen(true);
  }, []);

  const handleUserSubmit = useCallback(async (payload) => {
    try {
      if (editingUser) {
        await run('guncelleKullanici', { ...payload, id: editingUser.id });
      } else {
        await run('ekleKullanici', payload);
      }
      setUserFormOpen(false);
    } catch (e) {
      alert(e.message);
    }
  }, [editingUser, run]);

  const handleSilUser = async (id) => {
    if (id === kullanici?.id) {
      alert('Kendinizi silemezsiniz.');
      return;
    }
    if (!window.confirm('Bu kullanıcı silinsin mi?')) return;
    try {
      await run('silKullanici', { id });
    } catch (e) {
      alert(e.message);
    }
  };

  const handleToggleAktif = async (user) => {
    try {
      await run('guncelleKullanici', { id: user.id, aktif: !user.aktif });
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Kullanıcılar"
        subtitle="Kullanıcı yönetimi, roller ve depo atamaları"
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'Yeni Kullanıcı', onClick: handleNewUser, variant: 'primary', icon: 'user-plus' },
        ]}
        search={{
          placeholder: 'Ad, email, rol veya depo ara...',
          onChange: () => {},
        }}
        tabs={[
          { id: 'table', label: 'Tablo', icon: 'table', count: kullanicilar.length },
          { id: 'cards', label: 'Kartlar', icon: 'grid', count: kullanicilar.length },
        ]}
        activeTab={viewMode}
        onTabChange={setViewMode}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Toplam</p>
            <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">{stats.toplam}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Aktif</p>
            <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{stats.aktif}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Depo Sorumlusu</p>
            <p className="mt-1 text-2xl font-semibold text-primary tabular-nums">{stats.yonetici}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Fasoncu</p>
            <p className="mt-1 text-2xl font-semibold text-accent tabular-nums">{stats.fasoncu}</p>
          </div>
          <div className="card p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">Muhasebe</p>
            <p className="mt-1 text-2xl font-semibold text-success tabular-nums">{stats.muhasebe}</p>
          </div>
        </div>

        {viewMode === 'table' ? (
          <section className="card p-0" aria-labelledby="kullanici-tablo-title">
            <div className="border-b border-border px-5 py-4">
              <h2 id="kullanici-tablo-title" className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                Kullanıcı Listesi ({kullanicilar.length})
              </h2>
            </div>
            <DataTable
              data={kullanicilar}
              columns={[
                { key: 'ad', header: 'Ad Soyad', className: 'font-medium min-w-[180px]' },
                { key: 'email', header: 'E-posta', className: 'min-w-[200px] text-ink-muted font-mono text-sm' },
                {
                  key: 'rol',
                  header: 'Rol',
                  className: 'min-w-[140px]',
                  render: (v) => <RolBadge rol={v} size="sm" />,
                },
                {
                  key: 'aktif',
                  header: 'Durum',
                  className: 'min-w-[100px]',
                  render: (v) => (
                    <DurumBadge durum={v ? 'aktif' : 'pasif'} size="sm" />
                  ),
                },
                { key: 'depo', header: 'Depo', className: 'min-w-[160px]', render: (v) => <Badge variant="depo" size="sm">{v}</Badge> },
                { key: 'sonGiris', header: 'Son Giriş', className: 'min-w-[160px] text-ink-muted text-sm', render: (v) => v ? new Date(v).toLocaleString('tr-TR') : 'Hiç yok' },
                { key: 'createdAt', header: 'Oluşturma', className: 'min-w-[160px] text-ink-muted text-sm', render: (v) => new Date(v).toLocaleString('tr-TR') },
                {
                  key: 'actions',
                  header: '',
                  width: '120px',
                  render: (_, row) => (
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleEditUser(row)}
                        className="p-1.5 rounded-lg text-ink-muted hover:bg-surface hover:text-primary transition-colors focus-ring"
                        aria-label={`${row.ad} düzenle`}
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleToggleAktif(row)}
                        className={`p-1.5 rounded-lg transition-colors focus-ring ${
                          row.aktif ? 'text-success hover:bg-success-soft' : 'text-warning hover:bg-warning-soft'
                        }`}
                        aria-label={`${row.ad} ${row.aktif ? 'pasif yap' : 'aktif yap'}`}
                        title={row.aktif ? 'Pasif Yap' : 'Aktif Yap'}
                      >
                        {row.aktif ? (
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        ) : (
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                          </svg>
                        )}
                      </button>
                      <button
                        onClick={() => handleSilUser(row.id)}
                        className="p-1.5 rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors focus-ring"
                        aria-label={`${row.ad} sil`}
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
              striped
              hoverable
              emptyMessage="Kullanıcı yok"
              virtualized
              rowHeight={52}
            />
          </section>
        ) : (
          <section aria-labelledby="kullanici-kartlar-title">
            <h2 id="kullanici-kartlar-title" className="sr-only">Kullanıcı Kartları</h2>
            {kullanicilar.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {kullanicilar.map((user) => (
                  <article key={user.id} className="card p-5 hover:shadow-card-hover transition-shadow">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                          <span className="text-xl font-bold">{user.ad.charAt(0).toUpperCase()}</span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-ink truncate">{user.ad}</h3>
                          <p className="text-sm text-ink-muted truncate max-w-[200px]">{user.email}</p>
                        </div>
                      </div>
                      <DurumBadge durum={user.aktif ? 'aktif' : 'pasif'} size="sm" />
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <RolBadge rol={user.rol} size="sm" />
                        <Badge variant="depo" size="sm">{user.depo}</Badge>
                      </div>
                      <div className="text-ink-muted">
                        <span>Son giriş: </span>
                        {user.sonGiris ? new Date(user.sonGiris).toLocaleString('tr-TR') : 'Hiç yok'}
                      </div>
                      <div className="text-ink-muted">
                        <span>Oluşturma: </span>
                        {new Date(user.createdAt).toLocaleString('tr-TR')}
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-border flex items-center gap-2">
                      <button
                        onClick={() => handleEditUser(user)}
                        className="btn-ghost btn-sm flex-1 gap-1.5"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Düzenle
                      </button>
                      <button
                        onClick={() => handleToggleAktif(user)}
                        className={`btn-ghost btn-sm flex-1 gap-1.5 ${user.aktif ? 'text-warning' : 'text-success'}`}
                      >
                        {user.aktif ? (
                          <>
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Pasif Yap
                          </>
                        ) : (
                          <>
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                            Aktif Yap
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleSilUser(user.id)}
                        className="btn-ghost btn-sm text-danger hover:bg-danger-soft gap-1.5"
                        disabled={user.id === kullanici?.id}
                      >
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Sil
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty text="Kullanıcı yok" className="py-16" />
            )}
          </section>
        )}

        {/* User Form SlideOver */}
        <SlideOver
          isOpen={userFormOpen}
          onClose={() => { setUserFormOpen(false); setEditingUser(null); }}
          title={editingUser ? 'Kullanıcı Düzenle' : 'Yeni Kullanıcı'}
          width="500px"
          footer={
            <div className="flex w-full justify-end gap-3">
              <button type="button" onClick={() => { setUserFormOpen(false); setEditingUser(null); }} className="btn-ghost">İptal</button>
              <button type="submit" form="kullanici-form" className="btn">Kaydet</button>
            </div>
          }
        >
          <form id="kullanici-form" className="space-y-4" onSubmit={(e) => {
    e.preventDefault();
    const payload = {
      ad: document.getElementById("kullanici-ad").value.trim(),
      kullanici: document.getElementById("kullanici-email").value.trim(),
      email: document.getElementById("kullanici-email").value.trim(),
      rol: document.getElementById("kullanici-rol").value,
      depoId: document.getElementById("kullanici-depo").value || null,
    };
    const sifreEl = document.getElementById("kullanici-sifre");
    if (sifreEl) payload.sifre = sifreEl.value;
    const aktifEl = document.getElementById("kullanici-aktif");
    if (aktifEl) payload.aktif = aktifEl.checked;
    handleUserSubmit(payload);
  }}>
            <div className="input-group">
              <label htmlFor="kullanici-ad" className="label">Ad Soyad *</label>
              <input id="kullanici-ad" type="text" className="inp" required defaultValue={editingUser?.ad || ''} />
            </div>
            <div className="input-group">
              <label htmlFor="kullanici-email" className="label">E-posta *</label>
              <input id="kullanici-email" type="email" className="inp" required defaultValue={editingUser?.email || ''} />
            </div>
            {!editingUser && (
              <div className="input-group">
                <label htmlFor="kullanici-sifre" className="label">Şifre *</label>
                <input id="kullanici-sifre" type="password" className="inp" required autoComplete="new-password" />
              </div>
            )}
            <div className="input-group">
              <label htmlFor="kullanici-rol" className="label">Rol *</label>
              <select id="kullanici-rol" className="inp" required defaultValue={editingUser?.rol || 'yonetici'}>
                <option value="yonetici">Depo Sorumlusu</option>
                <option value="fasoncu">Fasoncu</option>
                <option value="muhasebe">Muhasebe</option>
                <option value="izleyici">İzleyici</option>
              </select>
            </div>
            <div className="input-group">
              <label htmlFor="kullanici-depo" className="label">Depo</label>
              <select id="kullanici-depo" className="inp" defaultValue={editingUser?.depoId || ''}>
                <option value="">Depo ataması yok</option>
                {(data.depolar || []).map(d => <option key={d.id} value={d.id}>{d.ad}</option>)}
              </select>
            </div>
            {editingUser && (
              <div className="input-group flex items-center gap-3">
                <input
                  id="kullanici-aktif"
                  type="checkbox"
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  defaultChecked={editingUser.aktif}
                />
                <label htmlFor="kullanici-aktif" className="label mb-0 cursor-pointer">Aktif Kullanıcı</label>
              </div>
            )}
          </form>
        </SlideOver>
      </main>
    </div>
  );
}

export default KullanicilarSayfa;