import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import { MobilAlt } from './MobilAlt';

export default function AppShell({ kullanici, onCikis }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync URL view param with navbar
  const currentView = new URLSearchParams(location.search).get('view') || 'stok';

  // Handle view change from URL or navbar
  const handleViewChange = useCallback((view) => {
    const params = new URLSearchParams(location.search);
    params.set('view', view);
    navigate(`?${params.toString()}`, { replace: true });
    setMobileMenuOpen(false);
  }, [location.search, navigate]);

  // Handle mobile menu toggle
  const handleToggleMobileMenu = useCallback(() => {
    setMobileMenuOpen((prev) => !prev);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Keyboard shortcut: Ctrl/Cmd + K for command palette (future)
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
      />

      {/* Main Content Area */}
      <main
        id="main-content"
        className={`
          transition-all duration-normal
          lg:ml-64
          ${mobileMenuOpen ? 'lg:ml-64' : 'lg:ml-64'}
        `}
        role="main"
        tabIndex={-1}
      >
        {/* Page Header Area - rendered by each page via PageHeader component */}
        <div className="p-4 lg:p-6 pt-6 lg:pt-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <MobilAlt
        aktif={currentView}
        onSec={handleViewChange}
        kullanici={kullanici}
        acik={mobileMenuOpen}
        onKapat={() => setMobileMenuOpen(false)}
      />
    </div>
  );
}