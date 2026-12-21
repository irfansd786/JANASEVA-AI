import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  page,
  totalItems,
  pageSize,
  onChange,
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  onChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4 text-sm text-[#64748B]">
      <span>
        Showing <strong className="text-[#172033]">{start}</strong>–<strong className="text-[#172033]">{end}</strong> of{' '}
        <strong className="text-[#172033]">{totalItems}</strong>
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 font-semibold text-[#172033] disabled:opacity-40 hover:bg-[#F7F9F8]"
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>
        <span className="px-2 font-semibold text-[#172033]">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 font-semibold text-[#172033] disabled:opacity-40 hover:bg-[#F7F9F8]"
        >
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
