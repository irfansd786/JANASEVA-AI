import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface FilterSelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface FilterSelectProps<T extends string = string> {
  value: T;
  options: Array<FilterSelectOption<T>>;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
  menuClassName?: string;
}

/**
 * Compact rounded custom dropdown that replaces unstyled native <select>
 * popups with a fixed-height scrollable emerald-themed container.
 */
export function FilterSelect<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
  menuClassName,
}: FilterSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative inline-block w-full min-w-[140px]', className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border bg-white px-3 text-left text-xs font-semibold text-[#172033] transition',
          open
            ? 'border-[#176B43] ring-2 ring-[#176B43]/15'
            : 'border-[#CBD5E1] hover:border-[#176B43]',
        )}
      >
        <span className="truncate">{selected?.label ?? ''}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform duration-150',
            open && 'rotate-180 text-[#176B43]',
          )}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            'absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[210px] overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white p-1 shadow-lg',
            menuClassName,
          )}
        >
          {options.map((opt) => {
            const isActive = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition',
                    isActive
                      ? 'bg-[#E8F5ED] font-bold text-[#0E4F32]'
                      : 'font-medium text-[#172033] hover:bg-[#F4FBF7]',
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-[#176B43]" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
