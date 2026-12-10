import { bildirimTestEt } from '../../lib/bildirim.js';
import { useState, useEffect } from 'react';
import {
  LayoutDashboard, Package, Truck, PackageOpen, MoreHorizontal,
  CheckCircle, GitBranch, Users, X, Sun, Moon, User, LogOut, Bell, MessageSquare, MapPin
} from 'lucide-react';

const MOBILE_TABS = {
  yonetici: [
    { key: 'stok', label: 'Stok', icon: LayoutDashboard },
    { key: 'cuval', label: 'Çuval', icon: Package },
    { key: 'giden', label: 'Giden', icon: Truck },
    { key: 'gelen', label: 'Gelen', icon: PackageOpen },
    { key: 'more', label: 'Menü', icon: MoreHorizontal, isMore: true },
  ],
  fasoncu: [
    { key: 'bildirim', label: 'Bildirim', icon: Bell },
    { key: 'rotasyon', label: 'Rotasyon', icon: GitBranch },
    { key: 'konum', label: 'Konum', icon: MapPin },
    { key: 'more', label: 'Menü', icon: MoreHorizontal, isMore: true },
  ],
  muhasebe: [
    { key: 'hareketler', label: 'Hareketler', icon: GitBranch },
    { key: 'ozet', label: 'Özet', icon: LayoutDashboard },
    { key: 'more', label: 'Menü', icon: MoreHorizontal, isMore: true },
  ],
};

const MORE_ITEMS = {
  yonetici: [
    { key: 'biten', label: 'Bitenler', icon: CheckCircle },
    { key: 'kullanicilar', label: 'Kullanıcılar', icon: Users },
  ],
  fasoncu: [],
  muhasebe: [],
};

const KEY_TO_VIEW = {
  stok: { view: 'stok' },
  cuval: { view: 'cuval' },
  giden: { view: 'giden' },
  gelen: { view: 'gelen' },
  biten: { view: 'biten' },
  kullanicilar: { view: 'kullanicilar' },
  bildirim: { view: 'fasoncu', tab: 'bildirimler' },
  rotasyon: { view: 'fasoncu', tab: 'rotasyonlar' },
  konum: { view: 'fasoncu', tab: 'konum' },
  ozet: { view: 'muhasebe', tab: 'ozet' },
  hareketler: { view: 'muhasebe', tab: '' },
};

export function MobilAlt({ aktif, onSec, kullanici, activeTab = '', onHesapAc, onCikis, okunmamisMesaj = 0, onMesajAc }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const role = kullanici?.rol || 'yonetici';
  const tabs = MOBILE_TABS[role] || MOBILE_TABS.yonetici;
  const moreItems = MORE_ITEMS[role] || [];

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'));
  }, [moreOpen]);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem('dark-mode', String(next));
    document.documentElement.classList.toggle('dark', next);
  };

  const handleTabClick = (key) => {
    if (key === 'more') {
      setMoreOpen((prev) => !prev);
      return;
    }
    const { view, tab = '' } = KEY_TO_VIEW[key] || { view: key };
    onSec(view, tab);
    setMoreOpen(false);
  };

  const getIsActive = (key) => {
    const { view, tab = '' } = KEY_TO_VIEW[key] || { view: key };
    if (aktif !== view) return false;
    if (tab) return tab === (activeTab || '');
    return true;
  };

  return (
    <>
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden animate-fade-in"
          onClick={() => setMoreOpen(false)}
          aria-hidden="true"
        />
      )}

      {moreOpen && (
        <div className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] left-0 right-0 z-50 px-3 pb-2 lg:hidden animate-slide-in" role="dialog" aria-label="Menü">
          <div className="rounded-2xl border border-border bg-surface-alt p-4 shadow-lift space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm text-ink">{kullanici?.ad || 'Kullanıcı'}</p>
                <p className="text-xs text-ink-muted">{kullanici?.rol || ''}</p>
              </div>
              <button
                onClick={() => setMoreOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:bg-surface hover:text-ink"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {moreItems.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {moreItems.map((item) => {
                  const Icon = item.icon;
                  const active = getIsActive(item.key);
                  return (
                    <button
                      key={item.key}
                      onClick={() => handleTabClick(item.key)}
                      className={`flex items-center gap-2.5 rounded-xl p-3 border text-left text-sm font-medium transition-colors ${
                        active
                          ? 'bg-accent-soft border-accent text-accent'
                          : 'border-border bg-surface text-ink hover:bg-primary-soft'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-border">

              <button
                type="button"
                onClick={async () => {
                  setMoreOpen(false);
                  try {
                    await bildirimTestEt();
                    if (window.trikoToast) window.trikoToast("Bildirim aktif! Telefonuna test bildirimi gönderildi.");
                  } catch (err) {
                    if (window.trikoToast) window.trikoToast(err.message || "Bildirim açılamadı", "error");
                    else alert(err.message);
                  }
                }}
                className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface py-2.5 text-xs font-medium text-ink"
              >
                <Bell className="h-4 w-4 text-primary" />
                <span>Bildirim</span>
              </button>

              <button
                type="button"
                onClick={() => { setMoreOpen(false); onMesajAc?.(); }}
                className="relative flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface py-2.5 text-xs font-medium text-ink"
              >
                <MessageSquare className="h-4 w-4 text-primary" />
                <span>Mesajlar</span>
                {okunmamisMesaj > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                    {okunmamisMesaj}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleDarkMode}
                className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface py-2.5 text-xs font-medium text-ink"
              >
                {darkMode ? <Sun className="h-4 w-4 text-warning" /> : <Moon className="h-4 w-4" />}
                <span>{darkMode ? 'Açık Mod' : 'Koyu Mod'}</span>
              </button>

              <button
                type="button"
                onClick={() => { setMoreOpen(false); onHesapAc?.(); }}
                className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-surface py-2.5 text-xs font-medium text-ink"
              >
                <User className="h-4 w-4 text-accent" />
                <span>Hesabım</span>
              </button>

              <button
                type="button"
                onClick={() => { setMoreOpen(false); onCikis?.(); }}
                className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border bg-danger-soft py-2.5 text-xs font-medium text-danger"
              >
                <LogOut className="h-4 w-4" />
                <span>Çıkış</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Yatay Alt Navigasyon Barı (Telefon + Tablet) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around gap-1 border-t border-border bg-surface-alt px-2 py-1.5 shadow-soft lg:hidden mobil-alt"
        role="tablist"
        aria-label="Ana navigasyon"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.isMore ? moreOpen : getIsActive(tab.key);
          return (
            <button
              key={tab.key}
              onClick={() => handleTabClick(tab.key)}
              className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 px-1 transition-colors ${
                isActive
                  ? 'bg-primary-soft text-primary font-semibold'
                  : 'text-ink-muted hover:text-ink'
              }`}
              role="tab"
              aria-selected={isActive}
              aria-label={tab.label}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] leading-none truncate max-w-[64px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
