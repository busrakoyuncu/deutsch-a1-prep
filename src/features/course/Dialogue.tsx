import { ArrowRightIcon, PlayIcon, StopIcon } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Dialogue as Lines } from '@/content/course-more';
import { saidAs } from '@/core/speaking';
import { hasWords } from '@/core/writing';
import { SayBox } from '@/features/trainers/SayBox';
import { useLanguage } from '@/i18n';
import { speak, stopSpeaking, useCanSpeak } from '@/providers/speech';
import { Button } from '@/ui/Button';
import { Mixed } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { Note } from '@/ui/Note';
import { Words } from '@/ui/Words';

type Line = Lines['lines'][number];

/** One line of the conversation. The second person stands further to the right. */
function Turn({ line, second }: { line: Line; second: boolean }) {
  const { pick } = useLanguage();
  return (
    <li className={`flex items-center gap-2 rounded-row bg-inset py-3 pr-2 pl-4 ${second ? 'ml-6 md:ml-16' : 'mr-6 md:mr-16'}`}>
      <span className="min-w-0 flex-1">
        <span lang="de" className="block text-lg leading-snug font-semibold"><Words text={line.de} /></span>
        <span className="block text-sm text-muted"><Mixed text={pick(line.meaning)} /></span>
      </span>
      <Listen text={line.de} />
    </li>
  );
}

/** What the learner says: the meaning is given, the German is said or typed. */
function MyTurn({ line, onDone }: { line: Line; onDone: () => void }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const [said, setSaid] = useState('');
  const [shown, setShown] = useState(false);
  const [wrong, setWrong] = useState(false);
  const check = () => {
    if (!hasWords(said)) return;
    if (saidAs(said, line.de)) onDone();
    else setWrong(true);
  };
  return (
    <div className="grid gap-3">
      <p><span className="label block">{t('dialogue.you')}</span><span className="text-lg font-semibold"><Mixed text={pick(line.meaning)} /></span></p>
      <SayBox label={t('course.youSaid')} value={said} onChange={(text) => { setSaid(text); setWrong(false); }} onSubmit={check} rows={1} shortcut={false} again={wrong} />
      <div aria-live="polite" className="empty:hidden">
        {wrong && !shown && <Note tone="wrong">{t('dialogue.other')}</Note>}
        {shown && <Note tone="info"><span lang="de" className="text-lg font-semibold"><Words text={line.de} /></span></Note>}
      </div>
      <p className="flex flex-wrap items-center gap-2">
        <Button onClick={check} disabled={!hasWords(said)}>{t('common.check')}</Button>
        {shown ? <button type="button" className="chip" onClick={onDone}>{t('dialogue.goOn')}</button> : <button type="button" className="chip" onClick={() => setShown(true)}>{t('course.showAnswer')}</button>}
      </p>
    </div>
  );
}

/** A short conversation: to read, to hear as a whole, and to take one of the two parts. It does not count. */
export function Dialogue({ dialogue: { place, lines } }: { dialogue: Lines }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const canSpeak = useCanSpeak();
  const [playing, setPlaying] = useState(false);
  /** Which person the learner is, and how many lines were spoken. */
  const [role, setRole] = useState<{ mine: 0 | 1; done: number }>();
  const box = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; stopSpeaking(); };
  }, []);
  const run = useRef(0);
  const stop = () => { run.current += 1; setPlaying(false); stopSpeaking(); };
  const play = () => {
    const own = (run.current += 1);
    const from = (at: number) => {
      if (!alive.current || own !== run.current) return;
      if (at >= lines.length || !speak(lines[at]!.de, () => from(at + 1))) setPlaying(false);
    };
    setPlaying(true);
    from(0);
  };
  /** Goes on to the learner's next line. What the other person says before it is shown and heard. */
  const goTo = (mine: 0 | 1, done: number) => {
    const next = done < lines.length && done % 2 !== mine ? done + 1 : done;
    if (next > done) speak(lines[done]!.de);
    setRole({ mine, done: next });
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('textarea, input, [data-again]')?.focus({ preventScroll: true }));
  };
  const take = (mine: 0 | 1) => { stop(); goTo(mine, 0); };
  const over = role !== undefined && role.done >= lines.length;

  return (
    <div ref={box} className="grid gap-4">
      <p className="text-aside text-muted">{pick(place)}</p>
      <ol className="grid gap-1.5 empty:hidden">
        {lines.slice(0, role ? role.done : lines.length).map((line, i) => <Turn key={i} line={line} second={i % 2 === 1} />)}
      </ol>
      {role && !over && <MyTurn key={role.done} line={lines[role.done]!} onDone={() => goTo(role.mine, role.done + 1)} />}
      <div aria-live="polite" className="empty:hidden">{over && <Note tone="right">{t('dialogue.done')}</Note>}</div>
      <p className="flex flex-wrap items-center gap-2">
        {!role && canSpeak && <button type="button" className="chip" onClick={playing ? stop : play}>{playing ? <StopIcon size={16} weight="fill" aria-hidden /> : <PlayIcon size={16} weight="fill" aria-hidden />}{t(playing ? 'dialogue.stop' : 'dialogue.play')}</button>}
        {!role && ([0, 1] as const).map((mine) => <button key={mine} type="button" className="chip" onClick={() => take(mine)}>{t(mine === 0 ? 'dialogue.first' : 'dialogue.second')}</button>)}
        {over && <button type="button" data-again className="chip" onClick={() => take(role.mine === 0 ? 1 : 0)}>{t('dialogue.swap')}<ArrowRightIcon size={16} weight="bold" aria-hidden /></button>}
        {role && <button type="button" className="chip" onClick={() => { stop(); setRole(undefined); }}>{t('dialogue.all')}</button>}
      </p>
    </div>
  );
}
