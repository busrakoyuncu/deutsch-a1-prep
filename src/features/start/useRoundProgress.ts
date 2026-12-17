import { useTranslation } from 'react-i18next';
import type { OpenRound } from '@/features/session/store';

/** "1 of 4 done". A form or message is a round of one, so there it only says that it was begun. */
export function useRoundProgress() {
  const { t } = useTranslation();
  return (round: OpenRound) => (round.total === 1 ? t('start.begun') : t('start.resume', round));
}
