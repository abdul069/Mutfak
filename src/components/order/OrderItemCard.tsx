import { Trash2, Check } from 'lucide-react';
import { Badge } from '@/components/ui/primitives';
import { cn, fmtQty, PRIORITY_LABEL } from '@/lib/utils';
import type { OrderListItem, OrderPriority } from '@/lib/database.types';

const priorityTone: Record<OrderPriority, 'urgent' | 'amber' | 'neutral'> = {
  dringend: 'urgent',
  deze_week: 'amber',
  kan_wachten: 'neutral',
};

interface Props {
  item: OrderListItem;
  selectable?: boolean;
  selected?: boolean;
  onToggle?: () => void;
  onDelete?: () => void;
  canDelete?: boolean;
}

export function OrderItemCard({
  item,
  selectable,
  selected,
  onToggle,
  onDelete,
  canDelete,
}: Props) {
  return (
    <div
      onClick={selectable ? onToggle : undefined}
      className={cn(
        'group flex items-center gap-4 rounded-2xl border bg-espresso-800/70 px-4 py-4 shadow-card transition-all md:px-5',
        item.priority === 'dringend' && 'border-l-4 border-l-urgent',
        selectable && 'cursor-pointer hover:border-gold-400/40',
        selected
          ? 'border-gold-400/70 bg-espresso-700/70 shadow-glow'
          : 'border-espresso-600/50',
      )}
    >
      {selectable && (
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 transition-colors',
            selected ? 'border-gold-400 bg-gold-400 text-espresso-900' : 'border-espresso-500',
          )}
        >
          {selected && <Check size={20} strokeWidth={3} />}
        </div>
      )}

      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-espresso-900/70 text-center">
        <span className="font-display text-xl font-bold leading-none text-gold-300">
          {fmtQty(item.quantity)}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-kiosk-base font-semibold leading-tight">{item.label}</p>
        <p className="mt-0.5 text-sm text-sand-400">
          {fmtQty(item.quantity)} {item.unit}
          {item.note ? ` · ${item.note}` : ''}
        </p>
      </div>

      <Badge tone={priorityTone[item.priority]}>{PRIORITY_LABEL[item.priority]}</Badge>

      {canDelete && onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="touch-target flex shrink-0 items-center justify-center rounded-xl text-sand-500 opacity-60 transition-opacity hover:bg-espresso-700 hover:text-urgent group-hover:opacity-100"
          aria-label="Verwijderen"
        >
          <Trash2 size={20} />
        </button>
      )}
    </div>
  );
}
