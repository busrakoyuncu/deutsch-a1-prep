import type { Hue } from './hue';

/** The dot in the colour of a skill. It always stands before the name, so it says nothing to a screen reader. */
export const Marker = ({ hue }: { hue?: Hue }) => <span aria-hidden data-hue={hue} className="inline-block size-2.5 shrink-0 rounded-full bg-hue" />;
