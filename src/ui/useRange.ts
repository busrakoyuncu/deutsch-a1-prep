import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/i18n';

const half = (value: number) => Math.round(value * 2) / 2;

/** "4.5 to 6", or just "6" when both ends are the same. Points are only ever given in halves. */
export function useRange() {
  const { t } = useTranslation();
  const { number } = useLanguage();
  return (low: number, high: number) => (half(low) === half(high) ? number(half(low)) : t('common.range', { low: number(half(low)), high: number(half(high)) }));
}
