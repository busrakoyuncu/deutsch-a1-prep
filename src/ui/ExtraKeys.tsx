import { useTranslation } from 'react-i18next';

const letters = ['ä', 'ö', 'ü', 'ß'];

/** Types a letter into the field that has the focus. Works with any text field, because it goes through the browser's own input event. */
function insert(letter: string) {
  const field = document.activeElement;
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
  const start = field.selectionStart ?? field.value.length;
  const end = field.selectionEnd ?? start;
  const prototype = field instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
  const next = field.value.slice(0, start) + letter + field.value.slice(end);
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(field, next);
  field.setSelectionRange(start + letter.length, start + letter.length);
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

/** For keyboards without German letters. Pressing a key leaves the focus in the field. */
export function ExtraKeys() {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('common.keys')} className="flex gap-1.5">
      {letters.map((letter) => (
        <button
          key={letter}
          type="button"
          tabIndex={-1}
          onPointerDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => insert(letter)}
          className="inline-flex size-11 items-center justify-center border-[1.5px] border-ink bg-paper press text-lg font-semibold hover:bg-track"
        >
          <span lang="de">{letter}</span>
        </button>
      ))}
    </div>
  );
}
