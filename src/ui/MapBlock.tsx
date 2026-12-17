import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';

const percent = (share: number) => `${Math.round(share * 1000) / 10}%`;

export const MapRow = ({ columns, children }: { columns: string; children: ReactNode }) => (
  <div className="map-row" style={{ '--columns': columns } as CSSProperties}>{children}</div>
);

/** A block of the map. Its size shows what it is worth, its fill how much of that is probably and possibly yours. */
export function MapBlock({ worth, low = 0, high = low, go, className, children, beside }: {
  worth: number;
  /** Shares from 0 to 1. */
  low?: number;
  high?: number;
  /** Where it leads, what it does, or nothing if it is not there yet. */
  go?: string | (() => void);
  className: string;
  children: ReactNode;
  /** A second link. It cannot be inside the first one. */
  beside?: ReactNode;
}) {
  const style = { '--worth': worth, '--low': percent(low), '--high': percent(high) } as CSSProperties;
  const fill = `min-w-0 rounded-[inherit] text-left ${className}`;
  return (
    <div className={`map-block ${go ? '' : 'map-later text-muted'}`} style={style}>
      {typeof go === 'string' ? <Link to={go} className={`map-go ${fill}`}>{children}</Link>
        : go ? <button type="button" onClick={go} className={`map-go ${fill}`}>{children}</button>
        : <div className={fill}>{children}</div>}
      {beside}
    </div>
  );
}
