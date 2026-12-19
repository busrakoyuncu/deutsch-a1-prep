import { useTranslation } from 'react-i18next';

const letters = ['ä', 'ö', 'ü', 'ß'];

type Field = HTMLInputElement | HTMLTextAreaElement;
const isField = (element: unknown): element is Field => element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && element.type === 'text');

/**
 * The text field that had the focus last. A key pressed with the mouse or a finger leaves the focus where it is.
 * A key reached with Tab takes it away, and the letter still has to go into the field.
 */
let lastField: Field | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener('focusin', (event) => {
    if (isField(event.target)) lastField = event.target;
  });
}

/** Types a letter into the field, where the cursor is. Works with any text field, because it goes through the browser's own input event. */
function insert(letter: string) {
  const active = document.activeElement;
  const field = isField(active) ? active : lastField;
  if (!field?.isConnected || field.disabled) return;
  const start = field.selectionStart ?? field.value.length;
  const end = field.selectionEnd ?? start;
  const prototype = field instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype;
  const next = field.value.slice(0, start) + letter + field.value.slice(end);
  Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(field, next);
  field.focus();
  field.setSelectionRange(start + letter.length, start + letter.length);
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

/** For keyboards without German letters. After a key, the focus is in the field again, so typing goes on. */
export function ExtraKeys() {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('common.keys')} className="flex gap-1 md:gap-1.5">
      {letters.map((letter) => (
        <button
          key={letter}
          type="button"
          onPointerDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => insert(letter)}
          className="inline-flex size-11 items-center justify-center rounded-xl bg-wash press text-lg font-semibold hover:bg-wash-hover"
        >
          <span lang="de">{letter}</span>
        </button>
      ))}
    </div>
  );
}
