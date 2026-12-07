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
  children
}) {
  const [currentView, setCurrentView] = useState(activeView || 'stok');

  // Sync with parent's activeView
  useEffect(() => {
    setCurrentView(activeView || 'stok');
  }, [activeView]);

  // Handle view change from navbar or mobile tabs
  const handleViewChange = useCallback((view, tab = '') => {
    setCurrentView(view);
    onViewChange?.(view, tab);
  }, [onViewChange]);

  // Handle mobile menu toggle
  const handleToggleMobileMenu = useCallback(() => {
    onMobileMenuToggle?.((prev) => !prev);
  }, [onMobileMenuToggle]);

  // Keyboard shortcut: Ctrl/Cmd + K for command palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        // TODO: Open CommandPalette
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-surface">
      {/* Navbar (Desktop) */}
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
      />

      {/* Main Content Area */}
      <main
        id="main-content"
        className={`transition-all duration-normal ${sidebarOpen ? "lg:ml-64" : "lg:ml-16"}`}
        role="main"
        tabIndex={-1}
      >
        {/* Page Header Area - rendered by each page via PageHeader component */}
        <div className="p-3 sm:p-4 lg:p-6 pt-4 lg:pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <MobilAlt
        aktif={currentView}
        activeTab={activeTab}
        onSec={handleViewChange}
        kullanici={kullanici}
        acik={mobileMenuOpen}
        onKapat={() => onMobileMenuToggle?.(false)}
      />
    </div>
  );
}