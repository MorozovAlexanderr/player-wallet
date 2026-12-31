import type { Currency } from './types';

const MINOR_UNIT_DIGITS = 2;

export const MONEY_INPUT_PATTERN = `\\d+([.,]\\d{1,${MINOR_UNIT_DIGITS}})?`;

export function parseMoney(input: string): number {
  const [major, fraction = ''] = input.split(/[.,]/);
  return Number(major + fraction.padEnd(MINOR_UNIT_DIGITS, '0'));
}

export function formatMoney(
  minorUnits: number,
  currency: Currency,
  options?: Pick<Intl.NumberFormatOptions, 'signDisplay'>,
): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    ...options,
  }).format(minorUnits / 10 ** MINOR_UNIT_DIGITS);
}
