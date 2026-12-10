import { useMemo, useState, useCallback } from 'react';
import { useTriko } from '../hooks/useTriko.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import { RolBadge, DurumBadge } from '../components/ui/Badge';
import { Empty } from '../components/ui/Empty.jsx';
import SlideOver from '../components/ui/SlideOver.jsx';

function KullanicilarSayfa({ kullanici, onCikis, refresh }) {
  const { data, refresh: trikoRefresh, run } = useTriko({ yonetici: true });
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'

  const kullanicilar = useMemo(() => {
    return (data.kullanicilar || []).map((k) => ({
      id: k.id,
      ad: k.ad || '-',
      kullanici: k.kullanici || k.email || '-',
      rol: k.rol,
      aktif: Boolean(k.aktif),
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
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  }, [editingUser, run]);

  const handleSilUser = async (id) => {
    if (id === kullanici?.id) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)('Kendinizi silemezsiniz.');
      return;
    }
    if (!window.confirm('Bu kullanıcı silinsin mi?')) return;
    try {
      await run('silKullanici', { id });
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  };

  const handleToggleAktif = async (user) => {
    try {
      await run('guncelleKullanici', { id: user.id, aktif: !user.aktif });
    } catch (e) {
      (window.trikoToast ? (m) => window.trikoToast(m, Uyarı) : alert)(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-bg pb-10">
      <PageHeader
        title="Kullanıcılar"
        subtitle="Kullanıcı yönetimi ve rol yetkilendirmeleri"
        actions={[
          { label: 'Yenile', onClick: trikoRefresh, variant: 'ghost', icon: 'refresh' },
          { label: 'Yeni Kullanıcı', onClick: handleNewUser, variant: 'primary', icon: 'user-plus' },
        ]}
        tabs={[
          { id: 'table', label: 'Tablo', icon: 'table', count: kullanicilar.length },
          { id: 'cards', label: 'Kartlar', icon: 'grid', count: kullanicilar.length },
        ]}
        activeTab={viewMode}
        onTabChange={setViewMode}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Summary Cards */}
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 mb-6">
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
                { key: 'kullanici', header: 'Kullanıcı Adı', className: 'min-w-[180px] text-ink-muted font-mono text-sm' },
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
                  render: (v) => <DurumBadge durum={v ? 'aktif' : 'pasif'} size="sm" />,
                },
                {
                  key: 'actions',
                  header: 'İşlemler',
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
                        disabled={row.id === kullanici?.id}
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
              emptyMessage="Kullanıcı yok"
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
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                          <span className="text-xl font-bold">{user.ad.charAt(0).toUpperCase()}</span>
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-ink truncate">{user.ad}</h3>
                          <p className="text-sm text-ink-muted font-mono truncate">@{user.kullanici}</p>
                        </div>
                      </div>
                      <DurumBadge durum={user.aktif ? 'aktif' : 'pasif'} size="sm" />
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <RolBadge rol={user.rol} size="sm" />
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-border flex items-center gap-2">
                      <button
                        onClick={() => handleEditUser(user)}
                        className="btn-ghost btn-sm flex-1 gap-1.5"
                      >
                        Düzenle
                      </button>
                      <button
                        onClick={() => handleToggleAktif(user)}
                        className={`btn-ghost btn-sm flex-1 gap-1.5 ${user.aktif ? 'text-warning' : 'text-success'}`}
                      >
                        {user.aktif ? 'Pasif Yap' : 'Aktif Yap'}
                      </button>
                      <button
                        onClick={() => handleSilUser(user.id)}
                        className="btn-ghost btn-sm text-danger hover:bg-danger-soft gap-1.5"
                        disabled={user.id === kullanici?.id}
                      >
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
          <form
            id="kullanici-form"
            key={editingUser?.id || 'yeni'}
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const payload = {
                ad: document.getElementById('kullanici-ad').value.trim(),
                kullanici: document.getElementById('kullanici-username').value.trim().toLowerCase(),
                rol: document.getElementById('kullanici-rol').value,
              };
              const sifreEl = document.getElementById('kullanici-sifre');
              if (sifreEl && sifreEl.value) payload.sifre = sifreEl.value;
              const aktifEl = document.getElementById('kullanici-aktif');
              if (aktifEl) payload.aktif = aktifEl.checked;
              handleUserSubmit(payload);
            }}
          >
            <div className="input-group">
              <label htmlFor="kullanici-ad" className="label">Ad Soyad *</label>
              <input id="kullanici-ad" type="text" className="inp" required defaultValue={editingUser?.ad || ''} />
            </div>
            <div className="input-group">
              <label htmlFor="kullanici-username" className="label">Kullanıcı Adı * (en az 3 karakter: a-z, 0-9, _ . -)</label>
              <input id="kullanici-username" type="text" className="inp font-mono" required minLength={3} defaultValue={editingUser?.kullanici || ''} />
            </div>
            <div className="input-group">
              <label htmlFor="kullanici-sifre" className="label">{editingUser ? 'Yeni Şifre (isteğe bağlı)' : 'Şifre * (en az 4 karakter)'}</label>
              <input id="kullanici-sifre" type="password" className="inp" required={!editingUser} minLength={4} autoComplete="new-password" />
            </div>
            <div className="input-group">
              <label htmlFor="kullanici-rol" className="label">Rol *</label>
              <select id="kullanici-rol" className="inp" required defaultValue={editingUser?.rol || 'yonetici'}>
                <option value="yonetici">Depo Sorumlusu</option>
                <option value="fasoncu">Fasoncu</option>
                <option value="muhasebe">Muhasebe</option>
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
