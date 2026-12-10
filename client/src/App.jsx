import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { KurulumEkrani, GirisEkrani } from './Auth1.jsx';
import { HesapFormu } from './components/hesap/HesapFormu.jsx';
import AppShell from './components/layout/AppShell.jsx';
import { bildirimleriAc, pushDestekli } from './lib/bildirim.js';
import CommandPalette from './components/ui/CommandPalette.jsx';
import { useTriko } from './hooks/useTriko.js';
import { useMesajlar } from './hooks/useMesajlar.js';
import { MesajPaneli } from './components/mesaj/MesajPaneli.jsx';
import { useToastlar, ToastKapsul } from './components/ui/Toast.jsx';
import { useGorevler } from './hooks/useGorevler.js';

// Yeni sayfalar
import StokOzetiNew from './pages/StokOzetiNew.jsx';
import CuvalListeNew from './pages/CuvalListeNew.jsx';
import GidenMallarNew from './pages/GidenMallarNew.jsx';
import BitenlerNew from './pages/BitenlerNew.jsx';
import GelenMallarNew from './pages/GelenMallarNew.jsx';
import FasoncuPanelNew from './pages/FasoncuPanelNew.jsx';
import MuhasebePanelNew from './pages/MuhasebePanelNew.jsx';
import KullanicilarNew from './pages/KullanicilarNew.jsx';

// Eski sayfalar (geriye uyumluluk için)
import { FasonculSayfa } from './components/fasoncu/FasonculSayfa.jsx';

function getRoleTabs(rol) {
  const allTabs = {
    yonetici: [
      { key: 'stok', label: 'Stok Özeti', icon: 'box', view: 'stok', tab: '' },
      { key: 'cuval', label: 'Çuvallar', icon: 'package', view: 'cuval', tab: '' },
      { key: 'giden', label: 'Giden Mallar', icon: 'truck', view: 'giden', tab: '' },
      { key: 'biten', label: 'Bitenler', icon: 'check-circle', view: 'biten', tab: '' },
      { key: 'gelen', label: 'Gelen Mallar', icon: 'download', view: 'gelen', tab: '' },
      { key: 'kullanicilar', label: 'Kullanıcılar', icon: 'users', view: 'kullanicilar', tab: '', adminOnly: true },
    ],
    fasoncu: [
      { key: 'bildirimler', label: 'Bildirimler', icon: 'bell', view: 'fasoncu', tab: 'bildirimler' },
      { key: 'rotasyonlar', label: 'Rotasyonlar', icon: 'git-branch', view: 'fasoncu', tab: 'rotasyonlar' },
      { key: 'konum', label: 'Konum', icon: 'map-pin', view: 'fasoncu', tab: 'konum' },
    ],
    muhasebe: [
      { key: 'hareketler', label: 'Hareketler', icon: 'list', view: 'muhasebe', tab: '' },
      { key: 'ozet', label: 'Özet', icon: 'pie-chart', view: 'muhasebe', tab: 'ozet' },
    ],
  };
  return allTabs[rol] || [];
}

// Sayfa bileşenlerini rol ve view'a göre getir
function getPageComponent(view, tab, rol) {
  if (rol === 'fasoncu') {
    return FasoncuPanelNew; // Yeni Fasoncu paneli tek sayfa, tab içinde yönetir
  }
  if (rol === 'muhasebe') {
    return MuhasebePanelNew; // Yeni Muhasebe paneli
  }

  // Yönetici (depo sorumlusu) sayfaları
  switch (view) {
    case 'stok': return StokOzetiNew;
    case 'cuval': return CuvalListeNew;
    case 'giden': return GidenMallarNew;
    case 'biten': return BitenlerNew;
    case 'gelen': return GelenMallarNew;
    case 'kullanicilar': return KullanicilarNew;
    // Geriye uyumluluk için eski sayfalar
    case 'fason': return FasonculSayfa; // Eski fason hareketleri
    default: return StokOzetiNew;
  }
}

// URL'den view ve tab parametrelerini oku
const GECERLI_VIEW = ['stok', 'cuval', 'giden', 'biten', 'gelen', 'kullanicilar', 'fason', 'fasoncu', 'muhasebe'];
function parseViewFromUrl() {
  const params = new URLSearchParams(window.location.search);
  let view = params.get('view') || 'stok';
  let tab = params.get('tab') || '';
  // Eski hatalı değerleri temizle (örn. "?view=kullanicilar" gibi string view'lar)
  view = view.startsWith('?') ? view.replace(/^.*view=/, '') : view;
  if (!GECERLI_VIEW.includes(view)) view = 'stok';
  return { view, tab };
}

// URL'yi güncelle (sayfa yenilemeden)
function updateUrl(view, tab = '') {
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('view', view);
  if (tab) url.searchParams.set('tab', tab);
  else url.searchParams.delete('tab');
  window.history.replaceState({}, '', url);
}

export default function App() {
  const [durum, setDurum] = useState('yukleniyor');
  const [kullanici, setKullanici] = useState(null);

  const [hesapAcik, setHesapAcik] = useState(false);
  const [mesajAcik, setMesajAcik] = useState(false);
  const mesajlar = useMesajlar();
  const sunucuToastlar = useToastlar();
  const [view, setView] = useState('stok');
  const [activeTab, setActiveTab] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Toast state (basit)
  const [toasts, setToasts] = useState([]);

  const toast = (msg, type = 'info') => {
    const id = Date.now() + Math.random();
    const hataMi = type === 'error' || type === 'hata';
    setToasts(t => [...t, {
      id,
      baslik: hataMi ? 'Uyarı' : (type && type !== 'info' ? type : 'Bilgi'),
      metin: String(msg || ''),
      tip: hataMi ? 'hata' : 'bilgi',
    }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500);
  };

  const kontrol = useCallback(async () => {
    try {
      const b = await api.get('/api/ben');
      if (b.durum === 'kurulum') return setDurum('kurulum');
      setKullanici(b.kullanici);
      setDurum('oturum');
    } catch {
      setDurum('giris');
    }
  }, []);

  useEffect(() => { kontrol(); }, [kontrol]);

  useEffect(() => {
    const k = () => { setDurum('giris'); toast('Oturum süreniz doldu, lütfen tekrar giriş yapın.', 'Oturum Kapandı'); };
    window.addEventListener('oturum-kapandi', k);
    return () => window.removeEventListener('oturum-kapandi', k);
  }, []);

  // URL değişikliklerini dinle (popstate)
  useEffect(() => {
    const handlePopState = () => {
      const { view: newView, tab: newTab } = parseViewFromUrl();
      setView(newView);
      setActiveTab(newTab);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Başlangıçta URL'den view oku (bozuk parametreleri de temizler)
  useEffect(() => {
    console.info('%c[triko] yeni navigasyon v2 aktif', 'color:#3d7a4f;font-weight:bold');
    const { view: initialView, tab: initialTab } = parseViewFromUrl();
    setView(initialView);
    setActiveTab(initialTab);
    updateUrl(initialView, initialTab);
  }, []);

  const girdi = (k) => {
    setKullanici(k);
    setDurum('oturum');
  };

  useEffect(() => {
    window.trikoToast = toast;
    return () => { delete window.trikoToast; };
  }, []);

  useEffect(() => {
    if (kullanici && pushDestekli() && Notification.permission === "granted") {
      bildirimleriAc().catch(() => {});
    }
  }, [kullanici?.id]);

  if (durum === 'yukleniyor') return <div className="p-10 text-center text-sm text-ink-muted">Yükleniyor…</div>;
  if (durum === 'kurulum') return <KurulumEkrani onTamam={girdi} />;
  if (durum === 'giris') return <GirisEkrani onTamam={girdi} />;

  // Şifre değiştirme zorunluluğu
  if (kullanici?.sifreDegistir) {
    return <HesapFormu zorunlu kullanici={kullanici} onTamam={setKullanici} />;
  }

  const tabs = getRoleTabs(kullanici?.rol || 'yonetici');
  const PageComponent = getPageComponent(view, activeTab, kullanici?.rol || 'yonetici');
  const canManageUsers = kullanici?.rol === 'yonetici';

  const handleViewChange = (newView, newTab = '') => {
    setView(newView);
    setActiveTab(newTab);
    updateUrl(newView, newTab);
    setMobileMenuOpen(false);
  };

  const handleSidebarToggle = () => setSidebarOpen(!sidebarOpen);

  // Command Palette komutları
  const commands = [
    // Navigation
    { id: 'nav-stok', label: 'Stok Özeti', description: 'Stok özeti sayfasına git', category: 'Navigation', action: () => handleViewChange('stok'), shortcut: '1', roles: ['yonetici'] },
    { id: 'nav-cuval', label: 'Çuvallar', description: 'Çuval listesi sayfasına git', category: 'Navigation', action: () => handleViewChange('cuval'), shortcut: '2', roles: ['yonetici'] },
    { id: 'nav-giden', label: 'Giden Mallar', description: 'Giden mallar sayfasına git', category: 'Navigation', action: () => handleViewChange('giden'), shortcut: '3', roles: ['yonetici'] },
    { id: 'nav-biten', label: 'Bitenler', description: 'Bitenler sayfasına git', category: 'Navigation', action: () => handleViewChange('biten'), shortcut: '4', roles: ['yonetici'] },
    { id: 'nav-gelen', label: 'Gelen Mallar', description: 'Gelen mallar sayfasına git', category: 'Navigation', action: () => handleViewChange('gelen'), shortcut: '5', roles: ['yonetici'] },
    { id: 'nav-kullanicilar', label: 'Kullanıcılar', description: 'Kullanıcı yönetimi', category: 'Navigation', action: () => handleViewChange('kullanicilar'), shortcut: '6', roles: ['yonetici'] },
    { id: 'nav-fasoncu', label: 'Fasoncu Paneli', description: 'Fasoncu paneline git', category: 'Navigation', action: () => handleViewChange('fasoncu', 'bildirimler'), shortcut: '1', roles: ['fasoncu'] },
    { id: 'nav-muhasebe', label: 'Muhasebe Paneli', description: 'Muhasebe paneline git', category: 'Navigation', action: () => handleViewChange('muhasebe'), shortcut: '1', roles: ['muhasebe'] },

    // Actions
    { id: 'action-refresh', label: 'Verileri Yenile', description: 'Tüm verileri yeniden yükle', category: 'Actions', action: () => toast('Veriler yenileniyor...'), shortcut: 'R', icon: 'refresh-cw' },
    { id: 'action-new-cuval', label: 'Yeni Çuval', description: 'Yeni çuval girişi oluştur', category: 'Actions', action: () => toast('Yeni çuval formu - henüz bağlı değil'), shortcut: 'C', roles: ['yonetici'] },
    { id: 'action-new-giden', label: 'Yeni Sevkiyat', description: 'Yeni giden mal sevkiyatı oluştur', category: 'Actions', action: () => toast('Yeni sevkiyat formu - henüz bağlı değil'), shortcut: 'G', roles: ['yonetici'] },

    // Settings
    { id: 'settings-theme', label: 'Tema Değiştir', description: 'Karanlık/Aydınlık modu değiştir', category: 'Settings', action: () => {
      const isDark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("dark-mode", String(isDark));
    }, shortcut: 'T', icon: 'sun' },
    { id: 'settings-sidebar', label: 'Kenar Çubuğu', description: 'Kenar çubuğunu aç/kapat', category: 'Settings', action: handleSidebarToggle, shortcut: 'B', icon: 'layout' },

    // Help
    { id: 'help-shortcuts', label: 'Klavye Kısayolları', description: 'Tüm kısayolları göster', category: 'Help', action: () => toast('Ctrl+K: Komut paleti | 1-6: Sekmeler | B: Sidebar | T: Tema'), shortcut: '?', icon: 'help-circle' },
  ];

  const filteredCommands = commands.filter(cmd => !cmd.roles || cmd.roles.includes(kullanici?.rol || 'yonetici'));

  return (
    <>
      <AppShell
        kullanici={kullanici}
        onCikis={async () => {
          await api.post('/api/cikis').catch(() => {});
          setKullanici(null);
          setDurum('giris');
        }}
        sidebarOpen={sidebarOpen}
        onSidebarToggle={handleSidebarToggle}
        mobileMenuOpen={mobileMenuOpen}
        onMobileMenuToggle={setMobileMenuOpen}
        activeView={view}
        activeTab={activeTab}
        onViewChange={handleViewChange}
        tabs={tabs}
        onHesapAc={() => setHesapAcik(true)}
        okunmamisMesaj={mesajlar.okunmamis}
        onMesajAc={() => setMesajAcik(true)}
      >
        <main className="flex-1 overflow-auto">
          <PageComponent
            kullanici={kullanici}
            onCikis={async () => {
              await api.post('/api/cikis').catch(() => {});
              setKullanici(null);
              setDurum('giris');
            }}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        </main>
      </AppShell>

      {/* Command Palette (Portal ile render edilir) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        commands={filteredCommands}
      />

      {/* Hesabım butonu */}
      <button
        onClick={() => setHesapAcik(true)}
        className="hidden lg:block fixed bottom-4 right-4 z-40 rounded-full bg-surface-alt px-3.5 py-2 text-xs font-medium text-ink shadow-soft border border-border hover:bg-primary-soft"
      >
        Hesabım
      </button>

      
      {mesajAcik && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setMesajAcik(false)} />
          <MesajPaneli
            kullanici={kullanici}
            liste={mesajlar.liste}
            yenile={mesajlar.yenile}
            onKapat={() => setMesajAcik(false)}
          />
        </>
      )}

      <ToastKapsul
        liste={[...sunucuToastlar.liste, ...toasts]}
        kapat={(id) => {
          sunucuToastlar.kapat(id);
          setToasts((t) => t.filter((x) => x.id !== id));
        }}
      />

      {hesapAcik && (
        <HesapFormu
          kullanici={kullanici}
          onTamam={(k) => { setKullanici(k); setHesapAcik(false); }}
          onKapat={() => setHesapAcik(false)}
        />
      )}

      {/* Global Ctrl+K handler */}
      <GlobalCommandPaletteHandler
        isOpen={commandPaletteOpen}
        onOpen={setCommandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </>
  );
}

// Global Ctrl+K handler component
function GlobalCommandPaletteHandler({ isOpen, onOpen, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else onOpen();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpen, onClose]);
  return null;
}