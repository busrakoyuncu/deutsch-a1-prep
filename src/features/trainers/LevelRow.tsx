import { useLanguage } from '@/i18n';

/** One row of the marking scheme: its three levels side by side, like a scale. The chosen one is in ink. */
export function LevelRow<T extends number>({ name, label, lang, levels, value, onChange }: {
  name: string;
  label: string;
  lang?: string;
  levels: { value: T; text: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
}) {
  const { number } = useLanguage();
  return (
    <fieldset className="mt-5">
      <legend lang={lang} className="float-left mb-2 w-full leading-snug font-semibold">{label}</legend>
      <div className="clear-both grid grid-cols-3 gap-2">
        {levels.map((level) => (
          <label key={level.value} className="flex option min-h-12 flex-col gap-x-2.5 gap-y-0.5 px-[calc(0.75rem-var(--edge))] leading-tight has-checked:bg-ink has-checked:text-paper md:flex-row md:items-center md:px-[calc(1rem-var(--edge))]">
            <input type="radio" name={name} checked={value === level.value} onChange={() => onChange(level.value)} className="sr-only" />
            <span className="font-display text-lg font-semibold whitespace-nowrap tabular-nums md:min-w-6">{number(level.value)}</span>
            <span className="text-sm">{level.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
