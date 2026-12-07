import { CheckCircle, AlertCircle, AlertTriangle, XCircle, Info, Clock, Truck, Package, GitBranch } from 'lucide-react';

const variantStyles = {
  // Status badges
  success: 'bg-success-soft text-success border-success-soft',
  warning: 'bg-warning-soft text-warning border-warning-soft',
  danger: 'bg-danger-soft text-danger border-danger-soft',
  info: 'bg-primary-soft text-primary border-primary-soft',
  neutral: 'bg-border text-ink-muted border-border',

  // Role badges
  yonetici: 'bg-primary-soft text-primary border-primary-soft',
  fasoncu: 'bg-accent-soft text-accent border-accent-soft',
  muhasebe: 'bg-success-soft text-success border-success-soft',
  izleyici: 'bg-border text-ink-muted border-border',

  // Action/State badges
  active: 'bg-success-soft text-success border-success-soft',
  inactive: 'bg-border text-ink-muted border-border',
  pending: 'bg-warning-soft text-warning border-warning-soft',
  approved: 'bg-success-soft text-success border-success-soft',
  rejected: 'bg-danger-soft text-danger border-danger-soft',
  completed: 'bg-primary-soft text-primary border-primary-soft',
  in_progress: 'bg-accent-soft text-accent border-accent-soft',
  cancelled: 'bg-danger-soft text-danger border-danger-soft',

  // Depo/Location badges
  depo: 'bg-primary-soft text-primary border-primary-soft',
  sube: 'bg-accent-soft text-accent border-accent-soft',

  // Outline variants
  outline: 'bg-transparent border-border text-ink',
  'outline-success': 'bg-transparent border-success text-success',
  'outline-warning': 'bg-transparent border-warning text-warning',
  'outline-danger': 'bg-transparent border-danger text-danger',
  'outline-primary': 'bg-transparent border-primary text-primary',
  'outline-accent': 'bg-transparent border-accent text-accent',
};

const sizeStyles = {
  sm: 'px-2 py-0.5 text-[10px] gap-1',
  md: 'px-2.5 py-1 text-xs gap-1.5',
  lg: 'px-3 py-1.5 text-sm gap-2',
};

const dotColors = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-primary',
  neutral: 'bg-ink-subtle',
  active: 'bg-success',
  inactive: 'bg-ink-subtle',
  pending: 'bg-warning',
  approved: 'bg-success',
  rejected: 'bg-danger',
  yonetici: 'bg-primary',
  fasoncu: 'bg-accent',
  muhasebe: 'bg-success',
};

const iconMap = {
  success: CheckCircle,
  warning: AlertTriangle,
  danger: AlertCircle,
  info: Info,
  pending: Clock,
  active: CheckCircle,
  inactive: XCircle,
  approved: CheckCircle,
  rejected: XCircle,
  completed: CheckCircle,
  in_progress: Truck,
  cancelled: XCircle,
  yonetici: Package,
  fasoncu: Truck,
  muhasebe: GitBranch,
  depo: Package,
  sube: GitBranch,
};

export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  icon = false,
  className = '',
  role = 'label',
}) {
  const VariantIcon = iconMap[variant];
  const dotColor = dotColors[variant] || dotColors.neutral;
  const baseStyles = 'inline-flex items-center font-medium border rounded-full transition-colors';
  const variantStyle = variantStyles[variant] || variantStyles.neutral;
  const sizeStyle = sizeStyles[size] || sizeStyles.md;

  return (
    <span
      className={`${baseStyles} ${variantStyle} ${sizeStyle} ${className}`}
      role={role}
      aria-label={typeof children === 'string' ? children : undefined}
    >
      {dot && (
        <span className={`${dotColor} rounded-full`} style={{
          width: size === 'sm' ? '5px' : size === 'md' ? '6px' : '8px',
          height: size === 'sm' ? '5px' : size === 'md' ? '6px' : '8px',
        }} aria-hidden="true" />
      )}
      {icon && VariantIcon && (
        <VariantIcon className="shrink-0" style={{
          width: size === 'sm' ? '10px' : size === 'md' ? '11px' : '13px',
          height: size === 'sm' ? '10px' : size === 'md' ? '11px' : '13px',
        }} aria-hidden="true" />
      )}
      {typeof children === 'string' ? (
        <span className="whitespace-nowrap">{children}</span>
      ) : (
        children
      )}
    </span>
  );
}

// Specialized badge components for common use cases

export function DurumBadge({ durum, ...props }) {
  const variantMap = {
    bekliyor: 'pending',
    onaylandi: 'approved',
    reddedildi: 'rejected',
    tamamlandi: 'completed',
    iptal: 'cancelled',
    aktif: 'active',
    pasif: 'inactive',
    yolda: 'in_progress',
    teslim_edildi: 'success',
    iade: 'warning',
  };
  const labelMap = {
    bekliyor: 'Bekliyor',
    onaylandi: 'Onaylandı',
    reddedildi: 'Reddedildi',
    tamamlandi: 'Tamamlandı',
    iptal: 'İptal',
    aktif: 'Aktif',
    pasif: 'Pasif',
    yolda: 'Yolda',
    teslim_edildi: 'Teslim Edildi',
    iade: 'İade',
  };
  return (
    <Badge
      variant={variantMap[durum] || 'neutral'}
      icon
      {...props}
    >
      {labelMap[durum] || durum}
    </Badge>
  );
}

export function RolBadge({ rol, ...props }) {
  const labelMap = {
    yonetici: 'Depo Sorumlusu',
    fasoncu: 'Fasoncu',
    muhasebe: 'Muhasebe',
    izleyici: 'İzleyici',
  };
  return (
    <Badge
      variant={rol}
      icon
      {...props}
    >
      {labelMap[rol] || rol}
    </Badge>
  );
}

export function SayiBadge({ sayi, max = 99, ...props }) {
  if (!sayi || sayi === 0) return null;
  const display = sayi > max ? `${max}+` : sayi;
  return (
    <Badge variant="danger" size="sm" className="min-w-[20px] h-5 justify-center" {...props}>
      {display}
    </Badge>
  );
}

export function DepoBadge({ depoAdi, tip = 'depo', ...props }) {
  return (
    <Badge variant={tip} icon {...props}>
      {depoAdi}
    </Badge>
  );
}