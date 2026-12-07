import { Search, Filter, Plus, ChevronDown, X, LayoutGrid, Table, RefreshCw, Truck, UserPlus } from 'lucide-react';
const ACTION_ICONS = { refresh: RefreshCw, plus: Plus, truck: Truck, "user-plus": UserPlus };
import { useState, useRef, useEffect } from 'react';

export default function PageHeader({
  title,
  subtitle,
  searchPlaceholder = 'Ara...',
  searchValue = '',
  onSearchChange,
  filters = [],
  filterValues = {},
  onFilterChange,
  actions = [],
  tabs = [],
  activeTab,
  onTabChange,
  className = '',
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef(null);

  // Close filter dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className={`page-header ${className}`} role="banner">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="page-title truncate">{title}</h1>
          {subtitle && <p className="page-subtitle mt-1">{subtitle}</p>}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto items-stretch sm:items-center">
          {/* Search */}
          {searchPlaceholder && (
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-subtle pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder={searchPlaceholder}
                className="inp pl-9 pr-3"
                aria-label={searchPlaceholder}
                autoComplete="off"
              />
            </div>
          )}

          {/* Tabs */}
          {tabs.length > 0 && (
            <div className="flex items-center gap-1 sm:w-auto w-full border-b border-border pb-2 sm:pb-0 sm:border-b-0 sm:border-r border-r sm:border-l-0">
              {tabs.map((tab, idx) => (
                <button
                  key={tab.id || idx}
                  onClick={() => onTabChange?.(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-soft text-primary border border-primary'
                      : 'text-ink-muted hover:bg-surface hover:text-ink'
                  }`}
                  aria-selected={activeTab === tab.id}
                  role="tab"
                >
                  {tab.icon && (
                    <span className="flex h-4 w-4" aria-hidden="true">
                      {tab.icon === 'table' && <Table className="h-4 w-4" />}
                      {tab.icon === 'grid' && <LayoutGrid className="h-4 w-4" />}
                      {tab.icon === 'clock' && <span>🕐</span>}
                      {tab.icon === 'list' && <span>📋</span>}
                      {tab.icon === 'bell' && <span>🔔</span>}
                      {tab.icon === 'download' && <span>⬇️</span>}
                      {tab.icon === 'upload' && <span>⬆️</span>}
                      {tab.icon === 'check-circle' && <span>✅</span>}
                      {tab.icon === 'box' && <span>📦</span>}
                      {tab.icon === 'package' && <span>📦</span>}
                      {tab.icon === 'truck' && <span>🚛</span>}
                      {tab.icon === 'users' && <span>👥</span>}
                      {tab.icon === 'git-branch' && <span>🔀</span>}
                      {tab.icon === 'map-pin' && <span>📍</span>}
                      {tab.icon === 'pie-chart' && <span>📊</span>}
                    </span>
                  )}
                  <span className="hidden sm:inline">{tab.label}</span>
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className={`badge ${activeTab === tab.id ? 'badge-primary-soft' : 'badge-outline'} text-xs`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Filters Dropdown */}
          {filters.length > 0 && (
            <div className="relative" ref={filterRef}>
              <button
                onClick={() => setFilterOpen(!filterOpen)}
                className={`btn-ghost gap-1.5 ${filterOpen ? 'bg-primary-soft text-primary border-primary' : ''}`}
                aria-expanded={filterOpen}
                aria-haspopup="listbox"
                aria-label="Filtreler"
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Filtreler</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${filterOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                {/* Active filter count badge */}
                {Object.values(filterValues).some(v => v && v !== 'all') && (
                  <span className="badge badge-primary ml-1">
                    {Object.values(filterValues).filter(v => v && v !== 'all').length}
                  </span>
                )}
              </button>

              {filterOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-border bg-surface-alt shadow-lift animate-slide-in p-3" role="listbox">
                  {filters.map((filter) => (
                    <div key={filter.key} className="mb-3 last:mb-0">
                      <label className="label">{filter.label}</label>
                      {filter.type === 'select' ? (
                        <select
                          value={filterValues[filter.key] || ''}
                          onChange={(e) => onFilterChange?.(filter.key, e.target.value)}
                          className="inp inp-sm"
                          aria-label={filter.label}
                        >
                          <option value="">Tümü</option>
                          {filter.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      ) : filter.type === 'multiSelect' ? (
                        <div className="space-y-1 max-h-40 overflow-y-auto">
                          {filter.options?.map((opt) => (
                            <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={(filterValues[filter.key] || []).includes(opt.value)}
                                onChange={(e) => {
                                  const current = filterValues[filter.key] || [];
                                  const next = e.target.checked
                                    ? [...current, opt.value]
                                    : current.filter((v) => v !== opt.value);
                                  onFilterChange?.(filter.key, next);
                                }}
                                className="h-4 w-4 rounded border-border text-accent focus:ring-accent"
                              />
                              <span className="text-sm text-ink">{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      ) : filter.type === 'dateRange' ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="date"
                            value={filterValues[filter.key]?.from || ''}
                            onChange={(e) => onFilterChange?.(filter.key, { ...filterValues[filter.key], from: e.target.value })}
                            className="inp inp-sm flex-1"
                            aria-label={`${filter.label} başlangıç`}
                          />
                          <span className="text-ink-muted">–</span>
                          <input
                            type="date"
                            value={filterValues[filter.key]?.to || ''}
                            onChange={(e) => onFilterChange?.(filter.key, { ...filterValues[filter.key], to: e.target.value })}
                            className="inp inp-sm flex-1"
                            aria-label={`${filter.label} bitiş`}
                          />
                        </div>
                      ) : null}
                    </div>
                  ))}
                  <div className="mt-3 pt-3 border-t border-border flex gap-2">
                    <button
                      onClick={() => {
                        const cleared = {};
                        filters.forEach(f => cleared[f.key] = f.type === 'multiSelect' ? [] : '');
                        onFilterChange?.('__clear__', cleared);
                        setFilterOpen(false);
                      }}
                      className="btn-ghost btn-sm flex-1"
                    >
                      Temizle
                    </button>
                    <button
                      onClick={() => setFilterOpen(false)}
                      className="btn btn-sm flex-1"
                    >
                      Uygula
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2">
            {actions.map((action, idx) => (
              <button
                key={action.key || idx}
                onClick={action.onClick}
                disabled={action.disabled}
                className={`${action.variant === 'ghost' ? 'btn-ghost' : action.variant === 'outline' ? 'btn-outline' : action.variant === 'danger' ? 'btn-danger' : 'btn'} ${action.size === 'sm' ? 'btn-sm' : action.size === 'lg' ? 'btn-lg' : ''}`}
                aria-label={action.label}
              >
                {action.icon && (() => { const I = typeof action.icon === "string" ? ACTION_ICONS[action.icon] : action.icon; return I ? <I className="h-4 w-4" aria-hidden="true" /> : null; })()}
                <span className="hidden sm:inline">{action.label}</span>
                {action.badge && <span className="badge badge-primary">{action.badge}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}