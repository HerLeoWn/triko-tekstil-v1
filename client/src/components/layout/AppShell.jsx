import { useState, useEffect, useCallback } from 'react';
import Navbar from './Navbar';
import { MobilAlt } from './MobilAlt';

export default function AppShell({
  kullanici,
  onCikis,
  sidebarOpen,
  onSidebarToggle,
  mobileMenuOpen,
  onMobileMenuToggle,
  activeView,
  activeTab,
  onViewChange,
  tabs,
  onHesapAc,
  okunmamisMesaj = 0,
  onMesajAc,
  children,
}) {
  const [currentView, setCurrentView] = useState(activeView || 'stok');

  useEffect(() => {
    setCurrentView(activeView || 'stok');
  }, [activeView]);

  const handleViewChange = useCallback((view, tab = '') => {
    setCurrentView(view);
    onViewChange?.(view, tab);
  }, [onViewChange]);

  const handleToggleMobileMenu = useCallback(() => {
    onMobileMenuToggle?.((prev) => !prev);
  }, [onMobileMenuToggle]);

  return (
    <div className="min-h-screen bg-surface overflow-x-hidden">
      <Navbar
        kullanici={kullanici}
        onCikis={onCikis}
        onToggleMobileMenu={handleToggleMobileMenu}
        collapsed={!sidebarOpen}
        onToggle={onSidebarToggle}
        tabs={tabs}
        activeView={currentView}
        activeTab={activeTab}
        onViewChange={handleViewChange}
        okunmamisMesaj={okunmamisMesaj}
        onMesajAc={onMesajAc}
      />

      <main
        id="main-content"
        className={`transition-all duration-normal ${sidebarOpen ? 'lg:ml-[var(--sidebar-width,256px)]' : 'lg:ml-[var(--sidebar-collapsed,64px)]'}`}
        role="main"
        tabIndex={-1}
      >
        <div className="min-w-0 max-w-full overflow-x-hidden p-3 sm:p-4 lg:p-6 pt-4 lg:pt-8 pb-[var(--nav-height,5.5rem)] lg:pb-8">
          {children}
        </div>
      </main>

      <MobilAlt
        aktif={currentView}
        activeTab={activeTab}
        onSec={handleViewChange}
        kullanici={kullanici}
        onHesapAc={onHesapAc}
        onCikis={onCikis}
        okunmamisMesaj={okunmamisMesaj}
        onMesajAc={onMesajAc}
      />
    </div>
  );
}
