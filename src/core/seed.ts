/* Стартовый спрайт, если автосохранения нет. */
import { pixels as P } from './pixels';
import { util as U } from './utils';

export function seedInvader(): void {
  const rows = [
    '..X.....X..',
    '...X...X...',
    '..XXXXXXX..',
    '.XX.XXX.XX.',
    'XXXXXXXXXXX',
    'X.XXXXXXX.X',
    'X.X.....X.X',
    '...XX.XX...'
  ];
  const body = U.hexRgba('#a7f070');
  const shade = U.hexRgba('#38b764');
  const eye = U.hexRgba('#1a1c2c');
  const ox = 5;
  const oy = 8;

  rows.forEach((row, ry) => {
    for (let rx = 0; rx < 11; rx++) {
      let col: [number, number, number, number] | null = null;
      if (row[rx] === 'X') col = ry >= 5 ? shade : body;
      else if (ry === 3 && (rx === 3 || rx === 7)) col = eye;
      if (!col) continue;
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          P.setRaw(ox + rx * 2 + sx, oy + ry * 2 + sy, col);
        }
      }
    }
  });
}
