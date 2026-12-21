import { cn } from '@/utils/cn';

interface BrandLogoProps {
  compact?: boolean;
  dark?: boolean;
  subtitle?: string;
  className?: string;
}

export function BrandLogo({ compact = false, dark = false, subtitle, className }: BrandLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={compact ? 34 : 40}
        height={compact ? 34 : 40}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          className="brand-logo-bg"
          fill={dark ? 'rgba(255,255,255,0.14)' : '#E8F5ED'}
        />
        <path
          d="M32 37.5C32 37.5 19.5 29.8 19.5 20.8C19.5 16.5 22.8 13.5 26.8 13.5C29.4 13.5 31.1 14.9 32 16.5C32.9 14.9 34.6 13.5 37.2 13.5C41.2 13.5 44.5 16.5 44.5 20.8C44.5 29.8 32 37.5 32 37.5Z"
          fill="#DC4C3E"
        />
        <path
          d="M12 43.5C15.5 39.8 20.4 39.2 24.4 40.8L31.4 43.5H39.2C41.1 43.5 42.6 45 42.6 46.8C42.6 48.2 41.6 49.4 40.3 49.8L29.6 52.8C27.5 53.4 25.2 53.3 23.2 52.5L13 48.6C11.1 47.9 10.6 45 12 43.5Z"
          className="brand-logo-hand"
          fill={dark ? '#FFFFFF' : '#176B43'}
        />
        <path
          d="M40.5 45.8L48.6 42.4C50.4 41.6 52.5 42.5 53.1 44.4C53.6 46 52.8 47.7 51.2 48.4L36.8 54.4C34.2 55.5 31.3 55.7 28.5 55L20 52.8"
          className="brand-logo-stroke"
          stroke={dark ? '#E8F5ED' : '#0E4F32'}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="flex flex-col leading-tight min-w-0">
        <span
          className={cn(
            'brand-logo-title font-extrabold tracking-tight truncate',
            compact ? 'text-base' : 'text-lg',
            dark ? 'text-white' : 'text-[#0E4F32]',
          )}
        >
          JANASEVA <span className={cn('brand-logo-accent', dark ? 'text-[#A7F3D0]' : 'text-[#176B43]')}>AI</span>
        </span>
        {subtitle && (
          <span
            className={cn(
              'text-[11px] font-medium truncate',
              dark ? 'text-emerald-100/80' : 'text-[#64748B]',
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
