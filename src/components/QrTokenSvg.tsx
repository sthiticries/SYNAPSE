import React, { useMemo } from 'react';

interface QrTokenSvgProps {
  value: string;
  size?: number;
  accentColor?: string;
}

/** Deterministic crisp SVG QR-style token matrix (visual pickup token) */
export const QrTokenSvg: React.FC<QrTokenSvgProps> = ({
  value,
  size = 112,
  accentColor = '#0f172a',
}) => {
  const modules = 21;

  const grid = useMemo(() => {
    let seed = 2166136261;
    for (let i = 0; i < value.length; i++) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    const nextBit = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) % 100 > 46;
    };

    const isFinder = (r: number, c: number) =>
      (r < 7 && c < 7) || (r < 7 && c >= modules - 7) || (r >= modules - 7 && c < 7);

    const finderCell = (r: number, c: number) => {
      const lr = r >= modules - 7 ? r - (modules - 7) : r;
      const lc = c >= modules - 7 ? c - (modules - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };

    const cells: { r: number; c: number; on: boolean }[] = [];
    for (let r = 0; r < modules; r++) {
      for (let c = 0; c < modules; c++) {
        let on = false;
        if (isFinder(r, c)) {
          on = finderCell(r, c);
        } else if (
          (r === 7 && c < 8) ||
          (c === 7 && r < 8) ||
          (r === 7 && c >= modules - 8) ||
          (c === modules - 8 && r < 8) ||
          (r === modules - 8 && c < 8) ||
          (c === 7 && r >= modules - 8)
        ) {
          on = false;
        } else if (r === 6 || c === 6) {
          on = (r + c) % 2 === 0;
        } else {
          on = nextBit();
        }
        cells.push({ r, c, on });
      }
    }
    return cells;
  }, [value]);

  const cellSize = size / (modules + 2);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`QR Token ${value}`}
      className="rounded-lg bg-white p-1 shadow-xs ring-1 ring-slate-200"
    >
      <rect width={size} height={size} fill="#ffffff" rx={4} />
      {grid.map(
        (cell) =>
          cell.on && (
            <rect
              key={`${cell.r}-${cell.c}`}
              x={(cell.c + 1) * cellSize}
              y={(cell.r + 1) * cellSize}
              width={cellSize + 0.15}
              height={cellSize + 0.15}
              fill={accentColor}
              rx={0.5}
            />
          )
      )}
    </svg>
  );
};
