import { useState } from 'react';
import { LayoutDashboard, Package, Truck, PackageOpen, MoreHorizontal, CheckCircle, GitBranch, Users, X, ChevronUp } from 'lucide-react';

// Tab configuration per role
const MOBILE_TABS = {
  yonetici: [
    { key: 'stok', label: 'Stok', icon: LayoutDashboard },
    { key: 'cuval', label: 'Çuval', icon: Package },
    { key: 'giden', label: 'Giden', icon: Truck },
    { key: 'gelen', label: 'Gelen', icon: PackageOpen },
    { key: 'more', label: 'Daha Fazla', icon: MoreHorizontal, isMore: true },
  ],
  fasoncu: [
    { key: 'bildirim', label: 'Bildirim', icon: PackageOpen },
    { key: 'rotasyon', label: 'Rotasyon', icon: GitBranch },
    { key: 'konum', label: 'Konum', icon: Truck },
    { key: 'more', label: 'Daha Fazla', icon: MoreHorizontal, isMore: true },
  ],
  muhasebe: [
    { key: 'ozet', label: 'Özet', icon: LayoutDashboard },
    { key: 'hareketler', label: 'Hareketler', icon: GitBranch },
    { key: 'more', label: 'Daha Fazla', icon: MoreHorizontal, isMore: true },
  ],
};

// More drawer items per role
const MORE_ITEMS = {
  yonetici: [
    { key: 'biten', label: 'Bitenler', icon: CheckCircle },
    { key: 'fason', label: 'Fason', icon: GitBranch },
    { key: 'kullanicilar', label: 'Kullanıcılar', icon: Users },
  ],
  fasoncu: [],
  muhasebe: [],
};

const TAB_LABELS = {
  stok: 'Stok',
  cuval: 'Çuval',
  giden: 'Giden',
  gelen: 'Gelen',
  biten: 'Bitenler',
  fason: 'Fason',
  kullanicilar: 'Kullanıcılar',
  bildirim: 'Bildirim',
  rotasyon: 'Rotasyon',
  konum: 'Konum',
  ozet: 'Özet',
  hareketler: 'Hareketler',
};

// Mobil tab key -> App view/tab eşlemesi
const KEY_TO_VIEW = {
  // yonetici
  stok: { view: 'stok' },
  cuval: { view: 'cuval' },
  giden: { view: 'giden' },
  gelen: { view: 'gelen' },
  biten: { view: 'biten' },
  fason: { view: 'fason' },
  kullanicilar: { view: 'kullanicilar' },
  // fasoncu
  bildirim: { view: 'fasoncu', tab: 'bildirimler' },
  rotasyon: { view: 'fasoncu', tab: 'rotasyonlar' },
  konum: { view: 'fasoncu', tab: 'konum' },
  // muhasebe
  ozet: { view: 'muhasebe', tab: 'ozet' },
  hareketler: { view: 'muhasebe', tab: '' },
};

export function MobilAlt({ aktif, onSec, kullanici, acik, onKapat, activeTab = '' }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const role = kullanici?.rol || 'yonetici';
  const tabs = MOBILE_TABS[role] || MOBILE_TABS.yonetici;
  const moreItems = MORE_ITEMS[role] || [];

  const handleTabClick = (key) => {
    if (key === 'more') {
      setMoreOpen(true);
      return;
    }
    const { view, tab = '' } = KEY_TO_VIEW[key] || { view: key };
    onSec(view, tab);
    setMoreOpen(false);
  };

  const handleMoreItemClick = (key) => {
    const { view, tab = '' } = KEY_TO_VIEW[key] || { view: key };
    onSec(view, tab);
    setMoreOpen(false);
  };

  const getIsActive = (key, tabKey = '') => {
    const { view, tab = '' } = KEY_TO_VIEW[key] || { view: key };
    if (aktif !== view) return false;
    if (tab) return tab === (tabKey || '');
    return true;
  };

  const getIcon = (icon) => {
    const Icon = icon;
    return <Icon className="h-5 w-5" aria-hidden="true" />;
  };

  // Close more drawer when clicking outside or pressing Escape
  // (handled by the overlay click)

  return (
    <>
      {/* More Drawer Overlay */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 animate-fade-in"
          onClick={() => setMoreOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* More Drawer */}
      {moreOpen && moreItems.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-in mobil-alt" role="dialog" aria-label="Daha fazla seçenek">
          <div className="bg-surface-alt border-t border-border rounded-t-2xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-ink">Daha Fazla</h3>
              <button
                onClick={() => setMoreOpen(false)}
                className="p-1 rounded-lg text-ink-muted hover:bg-surface hover:text-ink transition-colors focus-ring"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {moreItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => handleMoreItemClick(item.key)}
                  className={`
                    flex flex-col items-center gap-2 rounded-xl p-4 border border-border bg-surface
                    transition-all duration-fast focus-ring
                    ${getIsActive(item.key, activeTab) ? 'bg-accent-soft border-accent text-accent' : 'hover:bg-primary-soft/50 text-ink'}
                  `}
                  aria-current={getIsActive(item.key, activeTab) ? 'page' : undefined}
                >
                  {getIcon(item.icon)}
                  <span className="text-xs font-medium text-center">{item.label}</span>
                </button>
              ))}
            </div>
            {/* Drag handle */}
            <div className="mt-4 flex justify-center">
              <div className="h-1 w-10 rounded-full bg-border-strong" />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Tab Bar */}
      <nav
        className={`
          fixed inset-x-0 bottom-0 z-40 grid gap-2 border-t border-border bg-surface-alt/95 backdrop-blur p-2 sm:hidden mobil-alt
          ${moreOpen ? 'pb-48' : 'pb-safe'}
        `}
        role="tablist"
        aria-label="Ana navigasyon"
      >
        {tabs.map((tab) => {
          const isActive = !tab.isMore && getIsActive(tab.key, activeTab);
          const isMore = tab.isMore;

          if (isMore) {
            return (
              <button
                key="more"
                onClick={() => handleTabClick('more')}
                className={`
                  flex flex-col items-center gap-1 rounded-xl px-3 py-2.5 transition-all duration-fast focus-ring
                  ${moreOpen
                    ? 'bg-accent text-accent-foreground'
                    : isActive
                    ? 'bg-primary-soft text-primary'
                    : 'text-ink-muted hover:bg-surface hover:text-ink'}
                `}
                role="tab"
                aria-selected={moreOpen}
                aria-controls="more-drawer"
                aria-label="Daha fazla seçenek"
              >
                <MoreHorizontal className="h-6 w-6" aria-hidden="true" />
                <span className="text-[10px] font-medium">Daha Fazla</span>
              </button>
            );
          }

          return (
            <button
              key={tab.key}
              onClick={() => handleTabClick(tab.key)}
              className={`
                flex flex-col items-center gap-1 rounded-xl px-3 py-2.5 transition-all duration-fast focus-ring
                ${isActive
                  ? 'bg-primary-soft text-primary'
                  : 'text-ink-muted hover:bg-surface hover:text-ink'}
                flex-1
              `}
              role="tab"
              aria-selected={isActive}
              aria-label={TAB_LABELS[tab.key] || tab.label}
            >
              {getIcon(tab.icon)}
              <span className="text-[10px] font-medium truncate max-w-[60px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}