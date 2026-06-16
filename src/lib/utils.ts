import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { OrderPriority, CalendarEventKind } from './database.types';

/** Tailwind-class merge helper. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Sorteervolgorde van prioriteiten (dringend eerst). */
export const PRIORITY_ORDER: Record<OrderPriority, number> = {
  dringend: 0,
  deze_week: 1,
  kan_wachten: 2,
};

export const PRIORITY_LABEL: Record<OrderPriority, string> = {
  dringend: 'Dringend',
  deze_week: 'Deze week',
  kan_wachten: 'Kan wachten',
};

export const KIND_LABEL: Record<CalendarEventKind, string> = {
  shift: 'Shift',
  taak: 'Taak',
  levering: 'Levering',
  schoonmaak: 'Schoonmaak',
  afspraak: 'Afspraak',
};

/** Genereer een slug uit een vrije naam. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

/** Korte foutboodschap uit een onbekende error. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return 'Er ging iets mis.';
}

/** Formatteer een hoeveelheid netjes (geen ".00"). */
export function fmtQty(qty: number): string {
  return Number.isInteger(qty) ? String(qty) : qty.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}
