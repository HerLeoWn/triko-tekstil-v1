import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Search, Keyboard, ChevronRight, Zap, ExternalLink, FolderOpen, User, Settings, LogOut, Sun, Moon, Package, Truck, CheckCircle, PackageOpen, GitBranch, Users, LayoutDashboard } from 'lucide-react';
import { createPortal } from 'react-dom';

const COMMANDS = [
  // Navigation
  { id: 'nav-stok', label: 'Stok Özeti', description: 'Genel stok durumu ve özet', icon: LayoutDashboard, category: 'Navigasyon', action: 'nav', payload: 'stok', shortcut: 'G S' },
  { id: 'nav-cuval', label: 'Çuvallar', description: 'Depo bazlı çuval listesi', icon: Package, category: 'Navigasyon', action: 'nav', payload: 'cuval', shortcut: 'G Ç' },
  { id: 'nav-giden', label: 'Giden Mallar', description: 'Sevkiyat listesi ve yeni sevkiyat', icon: Truck, category: 'Navigasyon', action: 'nav', payload: 'giden', shortcut: 'G G' },
  { id: 'nav-biten', label: 'Bitenler', description: 'Bitmiş işler ve geri alma', icon: CheckCircle, category: 'Navigasyon', action: 'nav', payload: 'biten', shortcut: 'G B' },
  { id: 'nav-gelen', label: 'Gelen Mallar', description: 'Gelen mal onayları', icon: PackageOpen, category: 'Navigasyon', action: 'nav', payload: 'gelen', shortcut: 'G L' },
  { id: 'nav-fason', label: 'Fason Hareketleri', description: 'Fasoncu işlemleri ve onaylar', icon: GitBranch, category: 'Navigasyon', action: 'nav', payload: 'fason', shortcut: 'G F' },
  { id: 'nav-kullanicilar', label: 'Kullanıcılar', description: 'Kullanıcı yönetimi', icon: Users, category: 'Navigasyon', action: 'nav', payload: 'kullanicilar', shortcut: 'G K' },

  // Actions
  { id: 'action-yeni-sevkiyat', label: 'Yeni Sevkiyat Oluştur', description: 'Çoklu depo sevkiyat formu aç', icon: Truck, category: 'İşlemler', action: 'custom', payload: 'new-sevkiyat', shortcut: 'N S' },
  { id: 'action-yeni-cuval', label: 'Yeni Çuval Ekle', description: 'Stoğa yeni çuval ekle', icon: Package, category: 'İşlemler', action: 'custom', payload: 'new-cuval', shortcut: 'N Ç' },
  { id: 'action-gelen-bildir', label: 'Gelen Mal Bildir', description: 'Fasoncu olarak mal bildirimi gönder', icon: PackageOpen, category: 'İşlemler', action: 'custom', payload: 'bildirim', shortcut: 'N B' },

  // Settings & Utility
  { id: 'settings-dark', label: 'Koyu/Açık Mod Değiştir', description: 'Tema değiştir', icon: Sun, category: 'Ayarlar', action: 'custom', payload: 'toggle-dark', shortcut: 'T' },
  { id: 'settings-profile', label: 'Profilim', description: 'Kullanıcı ayarları', icon: User, category: 'Ayarlar', action: 'custom', payload: 'profile', shortcut: 'P' },
  { id: 'settings-logout', label: 'Çıkış Yap', description: 'Oturumu kapat', icon: LogOut, category: 'Ayarlar', action: 'custom', payload: 'logout', shortcut: 'Q' },

  // Help
  { id: 'help-shortcuts', label: 'Klavye Kısayolları', description: 'Tüm kısayolları göster', icon: Keyboard, category: 'Yardım', action: 'custom', payload: 'shortcuts', shortcut: '?' },
];

const CATEGORY_ORDER = ['Navigasyon', 'İşlemler', 'Ayarlar', 'Yardım'];
const CATEGORY_ICONS = {
  Navigasyon: FolderOpen,
  İşlemler: Zap,
  Ayarlar: Settings,
  Yardım: ExternalLink,
};

export default function CommandPalette({ isOpen, onClose, onAction, kullanici }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Filter commands based on role and query
  const filteredCommands = useMemo(() => {
    const role = kullanici?.rol || 'yonetici';
    let available = COMMANDS.filter(cmd => {
      // Filter by role
      if (cmd.payload === 'kullanicilar' && role !== 'yonetici') return false;
      if (cmd.payload === 'new-sevkiyat' && role !== 'yonetici') return false;
      if (cmd.payload === 'new-cuval' && role !== 'yonetici') return false;
      if (cmd.payload === 'bildirim' && role !== 'fasoncu') return false;
      return true;
    });

    // Filter by query
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      available = available.filter(cmd =>
        cmd.label.toLowerCase().includes(q) ||
        cmd.description.toLowerCase().includes(q) ||
        cmd.category.toLowerCase().includes(q) ||
        cmd.shortcut.toLowerCase().includes(q) ||
        cmd.id.toLowerCase().includes(q)
      );
    }

    return available;
  }, [query, kullanici?.rol]);

  // Group by category
  const groupedCommands = useMemo(() => {
    const groups = {};
    filteredCommands.forEach(cmd => {
      if (!groups[cmd.category]) groups[cmd.category] = [];
      groups[cmd.category].push(cmd);
    });
    return CATEGORY_ORDER
      .filter(cat => groups[cat]?.length)
      .map(cat => ({ category: cat, commands: groups[cat] }));
  }, [filteredCommands]);

  // Flatten for keyboard navigation
  const flatCommands = useMemo(() => groupedCommands.flatMap(g => g.commands), [groupedCommands]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Handle keyboard
  const handleKeyDown = useCallback((e) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'Escape':
        onClose();
        break;
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, flatCommands.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (flatCommands[selectedIndex]) {
          executeCommand(flatCommands[selectedIndex]);
        }
        break;
      case 'Tab':
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % flatCommands.length);
        break;
    }
  }, [isOpen, flatCommands, selectedIndex, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  // Scroll selected into view
  useEffect(() => {
    if (listRef.current && flatCommands[selectedIndex]) {
      const item = listRef.current.querySelector(`[data-index="${selectedIndex}"]`);
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex, flatCommands]);

  const executeCommand = (cmd) => {
    switch (cmd.action) {
      case 'nav':
        onAction?.('navigate', cmd.payload);
        onClose();
        break;
      case 'custom':
        onAction?.(cmd.payload, cmd);
        if (cmd.payload !== 'toggle-dark' && cmd.payload !== 'shortcuts') {
          onClose();
        }
        break;
    }
  };

  const handleInputChange = (e) => {
    setQuery(e.target.value);
    setSelectedIndex(0);
  };

  if (!isOpen) return null;

  const palette = (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 pointer-events-none animate-fade-in">
      <div className="pointer-events-auto w-full max-w-2xl mx-4">
        {/* Search Input */}
        <div className="rounded-t-2xl border border-border bg-surface-alt shadow-lift overflow-hidden">
          <div className="flex items-center gap-3 p-4">
            <Search className="h-5 w-5 text-ink-muted shrink-0" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleInputChange}
              placeholder="Komut ara veya sekme atla... (Ctrl+K)"
              className="flex-1 bg-transparent text-ink placeholder:text-ink-muted text-lg outline-none"
              autoComplete="off"
              spellCheck={false}
              aria-label="Komut paleti arama"
              aria-autocomplete="list"
              aria-controls="command-list"
              aria-activedescendant={flatCommands[selectedIndex] ? `cmd-${flatCommands[selectedIndex].id}` : undefined}
            />
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded bg-primary-soft text-primary text-[10px] font-mono">
              <Keyboard className="h-3 w-3" /> K
            </kbd>
          </div>
        </div>

        {/* Results */}
        <div
          id="command-list"
          className="rounded-b-2xl border border-t-0 border-border bg-surface-alt shadow-lift max-h-[50vh] overflow-y-auto"
          role="listbox"
          ref={listRef}
        >
          {groupedCommands.length === 0 ? (
            <div className="p-8 text-center text-ink-muted">
              <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>"{query}" için sonuç bulunamadı</p>
            </div>
          ) : (
            groupedCommands.map(({ category, commands }) => (
              <div key={category} className="border-t border-border first:border-t-0">
                <div className="px-4 py-2 bg-primary-soft/50">
                  <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                    {(() => {
                      const Icon = CATEGORY_ICONS[category];
                      return <Icon className="h-3.5 w-3.5" aria-hidden="true" />;
                    })()}
                    {category}
                  </div>
                </div>
                <div className="divide-y divide-border/50" role="group" aria-label={category}>
                  {commands.map((cmd, cmdIdx) => {
                    const globalIndex = flatCommands.indexOf(cmd);
                    const isSelected = globalIndex === selectedIndex;
                    const Icon = cmd.icon;

                    return (
                      <button
                        key={cmd.id}
                        id={`cmd-${cmd.id}`}
                        data-index={globalIndex}
                        onClick={() => executeCommand(cmd)}
                        onMouseEnter={() => setSelectedIndex(globalIndex)}
                        className={`w-full px-4 py-3 text-left transition-colors focus-ring ${
                          isSelected ? 'bg-accent-soft text-accent' : 'hover:bg-surface text-ink'
                        }`}
                        role="option"
                        aria-selected={isSelected}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft/50 shrink-0">
                            <Icon className={`h-5 w-5 ${isSelected ? 'text-accent' : 'text-ink-muted'}`} aria-hidden="true" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{cmd.label}</p>
                            <p className="text-[11px] truncate text-ink-muted">{cmd.description}</p>
                          </div>
                          <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface border border-border text-[10px] font-mono text-ink-muted">
                            {cmd.shortcut.split(' ').map((part, i) => (
                              <span key={i} className={i > 0 ? 'text-accent' : ''}>{part}</span>
                            ))}
                          </kbd>
                          {isSelected && <ChevronRight className="h-5 w-5 text-accent shrink-0" aria-hidden="true" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}

          {/* Footer hint */}
          <div className="px-4 py-3 border-t border-border bg-surface">
            <p className="text-[11px] text-center text-ink-muted">
              ↑↓ Navigasyon · Enter Seç · Esc Kapat
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(palette, document.body);
}

// Hook for using command palette globally
export function useCommandPalette(kullanici) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  // Global Ctrl+K handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAction = useCallback((action, payload) => {
    setPendingAction({ action, payload });
    // Caller should handle via effect or callback
  }, []);

  return { isOpen, open, close, pendingAction, setPendingAction, handleAction };
}