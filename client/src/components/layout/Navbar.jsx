import { useState, useEffect, useRef } from 'react';
import { LayoutDashboard, Package, Truck, CheckCircle, PackageOpen, GitBranch, Users, ChevronLeft, ChevronRight, Menu, X, LogOut, User, Sun, Moon, Bell, PieChart, MapPin, List } from 'lucide-react';

// Icon map: maps string names from App.jsx getRoleTabs to lucide-react components
const ICON_MAP = {
  box: LayoutDashboard,
  package: Package,
  truck: Truck,
  'check-circle': CheckCircle,
  download: PackageOpen,
  users: Users,
  bell: Bell,
  'git-branch': GitBranch,
  'map-pin': MapPin,
  list: List,
  'pie-chart': PieChart,
};

// Navigation items per role - matches the tabs from App.jsx
const NAV_ITEMS = {
  yonetici: [
    { key: 'stok', label: 'Stok Özeti', icon: LayoutDashboard, view: 'stok', tab: '' },
    { key: 'cuval', label: 'Çuvallar', icon: Package, view: 'cuval', tab: '' },
    { key: 'giden', label: 'Giden Mallar', icon: Truck, view: 'giden', tab: '' },
    { key: 'biten', label: 'Bitenler', icon: CheckCircle, view: 'biten', tab: '' },
    { key: 'gelen', label: 'Gelen Mallar', icon: PackageOpen, view: 'gelen', tab: '' },
    { key: 'kullanicilar', label: 'Kullanıcılar', icon: Users, view: 'kullanicilar', tab: '', adminOnly: true },
  ],
  fasoncu: [
    { key: 'bildirimler', label: 'Bildirimler', icon: Bell, view: 'fasoncu', tab: 'bildirimler' },
    { key: 'rotasyonlar', label: 'Rotasyonlar', icon: GitBranch, view: 'fasoncu', tab: 'rotasyonlar' },
    { key: 'konum', label: 'Konum', icon: MapPin, view: 'fasoncu', tab: 'konum' },
  ],
  muhasebe: [
    { key: 'hareketler', label: 'Hareketler', icon: GitBranch, view: 'muhasebe', tab: '' },
    { key: 'ozet', label: 'Özet', icon: PieChart, view: 'muhasebe', tab: 'ozet' },
  ],
};

const ROLE_LABELS = {
  yonetici: 'Depo Sorumlusu',
  fasoncu: 'Fasoncu',
  muhasebe: 'Muhasebe',
};

export default function Navbar({
  kullanici,
  tabs,
  activeView,
  activeTab,
  onViewChange,
  onCikis,
  collapsed,
  onToggle
}) {
  const [darkMode, setDarkMode] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navbarRef = useRef(null);

  // Dark mode - read from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('dark-mode');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initial = saved ? saved === 'true' : prefersDark;
    setDarkMode(initial);
    document.documentElement.classList.toggle('dark', initial);
  }, []);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem('dark-mode', next);
    document.documentElement.classList.toggle('dark', next);
  };

  // Get nav items for current role from tabs prop (passed from App)
  const items = tabs || NAV_ITEMS[kullanici?.rol] || NAV_ITEMS.yonetici;

  const isActive = (item) => {
    if (item.view !== activeView) return false;
    if (item.tab && item.tab !== activeTab) return false;
    return true;
  };

  const handleNavClick = (item) => {
    onViewChange(item.view, item.tab || '');
    if (mobileOpen) setMobileOpen(false);
  };

  const Icon = ({ icon }) => {
    const Component = typeof icon === "string" ? ICON_MAP[icon] : icon;
    return Component ? <Component className="h-5 w-5 shrink-0" aria-hidden="true" /> : null;
  };

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Navbar */}
      <aside
        ref={navbarRef}
        className={`
          fixed left-0 top-0 z-50 h-full border-r border-border bg-surface-alt transition-all duration-normal
          lg:translate-x-0
          ${collapsed ? 'w-16' : 'w-64'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
        aria-label="Ana navigasyon"
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-border">
          {!collapsed && (
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent">
                <Package className="h-5 w-5 text-accent-foreground" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-semibold text-primary">Triko Takip</h1>
                <p className="truncate text-[10px] text-ink-muted">{ROLE_LABELS[kullanici?.rol] || 'Yönetici'}</p>
              </div>
            </div>
          )}
          <button
            onClick={onToggle}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface hover:text-ink transition-colors focus-ring"
            aria-label={collapsed ? 'Navigasyonu genişlet' : 'Navigasyonu daralt'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1" role="navigation" aria-label="Ana menü">
          {items.map((item) => {
            const active = isActive(item);
            return (
              <button
                key={item.key}
                onClick={() => handleNavClick(item)}
                className={`
                  flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-all duration-fast focus-ring
                  ${active ? 'bg-primary-soft text-primary' : 'text-ink-muted hover:bg-surface hover:text-ink'}
                  ${collapsed ? 'justify-center items-center' : 'justify-start'}
                `}
                title={collapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
              >
                <Icon icon={item.icon} />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {active && !collapsed && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
                )}
              </button>
            );
          })}

          {/* Settings divider */}
          <div className="my-3 border-t border-border" role="separator" />

          {/* Dark mode toggle */}
          <button
            onClick={toggleDarkMode}
            className={`
              flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted
              hover:bg-surface hover:text-ink transition-all duration-fast focus-ring
              ${collapsed ? 'justify-center' : 'justify-start'}
            `}
            title={collapsed ? (darkMode ? 'Açık mod' : 'Koyu mod') : undefined}
            aria-label={darkMode ? 'Açık moda geç' : 'Koyu moda geç'}
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            {!collapsed && <span className="truncate">{darkMode ? 'Açık Mod' : 'Koyu Mod'}</span>}
          </button>

          {/* User menu */}
          {!collapsed && (
            <div className="pt-2 space-y-1">
              <div className="flex items-center gap-3 px-3 py-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft">
                  <User className="h-5 w-5 text-accent" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-sm text-ink">{kullanici?.ad || 'Kullanıcı'}</p>
                  <p className="truncate text-[10px] text-ink-muted">{kullanici?.rol || ''}</p>
                </div>
              </div>
              <button
                onClick={onCikis}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft transition-colors focus-ring"
              >
                <LogOut className="h-5 w-5" aria-hidden="true" />
                <span>Çıkış Yap</span>
              </button>
            </div>
          )}
        </nav>

        {/* Collapsed tooltip hint */}
        {collapsed && !mobileOpen && (
          <div className="absolute left-full top-16 z-50 mt-2 w-48 animate-slide-in" role="tooltip">
            <div className="rounded-xl border border-border bg-surface-alt p-2 shadow-lift">
              <p className="text-[11px] text-center text-ink-muted">Menüyü genişletmek için ok ikonuna tıklayın</p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Menu Button (only visible on mobile when navbar closed) */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-4 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lift animate-scale-in"
        aria-label="Menüyü aç"
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>
    </>
  );
}