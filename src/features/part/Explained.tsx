import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { explainedBy } from '@/content/course-more';
import { useLanguage } from '@/i18n';
import { Card } from '@/ui/Card';

/** The topics of Learn A1 that explain what a part, a rule or a word topic of the exam needs. */
export function Explained({ places }: { places: string[] }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const topics = explainedBy(places);
  if (topics.length === 0) return null;
  return (
    <Card label={t('partPage.explained')}>
      <p className="flex flex-wrap gap-2">{topics.map(({ topic, title }) => <Link key={topic} to={`/learn-a1/${topic}`} className="chip">{pick(title)}</Link>)}</p>
    </Card>
  );
}
