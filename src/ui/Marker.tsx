import type { Hue } from './hue';

/** The 10px square in the colour of a skill. It always stands before the name, so it says nothing to a screen reader. */
export const Marker = ({ hue }: { hue?: Hue }) => <span aria-hidden data-hue={hue} className="keyline inline-block size-2.5 shrink-0 bg-hue" />;
