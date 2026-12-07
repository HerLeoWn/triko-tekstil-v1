import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export function StatCards({ cards, className = '', columns = 4 }) {
  const colClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    5: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5',
    6: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
  };

  return (
    <div className={`grid gap-4 ${colClasses[columns] || colClasses[4]} ${className}`} role="list" aria-label="İstatistik kartları">
      {cards.map(({ key, ...rest }, index) => (
        <StatCard key={key || index} {...rest} />
      ))}
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  trend,
  trendLabel,
  icon,
  iconBg = 'primary',
  iconColor = 'primary',
  onClick,
  className = '',
  loading = false,
}) {
  const trendColors = {
    up: 'success',
    down: 'danger',
    neutral: 'ink-muted',
  };

  const trendIcons = {
    up: TrendingUp,
    down: TrendingDown,
    neutral: Minus,
  };

  const iconBgClasses = {
    primary: 'bg-primary-soft',
    accent: 'bg-accent-soft',
    success: 'bg-success-soft',
    warning: 'bg-warning-soft',
    danger: 'bg-danger-soft',
  };

  const iconColorClasses = {
    primary: 'text-primary',
    accent: 'text-accent',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
  };

  const TrendIcon = trendIcons[trend] || Minus;
  const trendColor = trendColors[trend] || 'ink-muted';

  if (loading) {
    return (
      <article className="card animate-pulse" role="listitem">
        <div className="h-4 w-3/4 bg-primary-soft/50 rounded mb-3" />
        <div className="h-8 w-1/2 bg-primary-soft/50 rounded" />
        <div className="h-3 w-3/4 bg-primary-soft/50 rounded mt-2" />
      </article>
    );
  }

  return (
    <article
      className={`card card-hover ${onClick ? 'cursor-pointer' : ''} ${className}`}
      role="listitem"
      onClick={onClick}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); }} : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-ink-subtle truncate">{title}</p>
          <p className="mt-1.5 text-2xl font-semibold text-ink tabular-nums truncate">{value}</p>
          {subtitle && (
            <p className="mt-1 text-sm text-ink-muted truncate">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 ${iconBgClasses[iconBg] || iconBgClasses.primary}`}>
            {typeof icon === 'function' ? (() => { const IconComp = icon; return <IconComp className={`h-5 w-5 ${iconColorClasses[iconColor] || iconColorClasses.primary}`} aria-hidden="true" />; })() : (
              <span className={`text-2xl ${iconColorClasses[iconColor] || iconColorClasses.primary}`}>{icon}</span>
            )}
          </div>
        )}
      </div>

      {(trend || trendLabel) && (
        <div className="mt-3 flex items-center gap-1.5">
          <TrendIcon className={`h-3.5 w-3.5 text-${trendColor}`} aria-hidden="true" />
          <span className={`text-sm font-medium text-${trendColor}`}>
            {trendLabel || (trend === 'up' ? 'Artış' : trend === 'down' ? 'Azalış' : 'Değişim yok')}
          </span>
        </div>
      )}
    </article>
  );
}

// Pre-built card configurations for common use cases
export const STOK_OZET_CARDS = [
  { key: 'toplamSeri', title: 'Toplam Seri', value: '0', icon: '📦', iconBg: 'primary' },
  { key: 'tamCuval', title: 'Tam Çuval', value: '0', icon: '📦', iconBg: 'accent' },
  { key: 'kismiCuval', title: 'Kısmi Çuval', value: '0', icon: '📦', iconBg: 'warning' },
  { key: 'depoSayisi', title: 'Depo Sayısı', value: '0', icon: '🏢', iconBg: 'success' },
];

export const MUHASEBE_OZET_CARDS = [
  { key: 'gelen', title: 'Gelen', value: '0', icon: '📥', iconBg: 'success' },
  { key: 'giden', title: 'Giden', value: '0', icon: '🚚', iconBg: 'primary' },
  { key: 'fason', title: 'Fason', value: '0', icon: '🔄', iconBg: 'accent' },
  { key: 'stok', title: 'Stok', value: '0', icon: '📦', iconBg: 'warning' },
];