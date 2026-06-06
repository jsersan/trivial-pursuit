import { CategoryId } from './models';

export type CellKind = 'normal' | 'wedge' | 'roll' | 'spoke' | 'hub';

/** Una casilla del tablero (anillo o brazo). */
export interface BoardCell {
  index: number;          // índice en el anillo (0..TOTAL-1); -1 para casillas de brazo
  category: CategoryId | null;
  kind: CellKind;
  x: number;              // posición relativa al centro
  y: number;
  angleDeg: number;       // rotación de la casilla para que "mire" al centro
  size: number;           // lado de la casilla
}

/** las 6 categorías clásicas que dan quesito, en orden de sector */
export const WEDGE_CATEGORIES: CategoryId[] = [
  'geography', 'entertainment', 'history', 'art', 'science', 'sports',
];

/** todas las categorías que aparecen en casillas normales */
const WHEEL: CategoryId[] = [
  'geography', 'entertainment', 'history', 'art', 'science', 'sports',
  'videogames', 'tvseries', 'music',
];

const RING_R = 250;
const HUB_R = 50;
const CELL = 34;
const WEDGE_SIZE = 46;
const SECTORS = 6;
const CELLS_PER_SECTOR = 6;
export const BOARD_SIZE = SECTORS * CELLS_PER_SECTOR; // 36 casillas en el anillo
const SPOKE_CELLS = 4;

/** Construye solo el anillo (lo que recorre la ficha en fase 1). */
export function buildBoard(): BoardCell[] {
  const cells: BoardCell[] = [];
  let wptr = 0;
  for (let i = 0; i < BOARD_SIZE; i++) {
    const ang = (i / BOARD_SIZE) * 2 * Math.PI - Math.PI / 2;
    const posInSector = i % CELLS_PER_SECTOR;
    const isWedge = posInSector === 0;
    const isRoll = posInSector === 3;

    let category: CategoryId | null;
    let kind: CellKind;
    let size = CELL;
    if (isWedge) {
      category = WEDGE_CATEGORIES[(i / CELLS_PER_SECTOR) | 0];
      kind = 'wedge'; size = WEDGE_SIZE;
    } else if (isRoll) {
      category = null; kind = 'roll';
    } else {
      category = WHEEL[wptr++ % WHEEL.length]; kind = 'normal';
    }

    cells.push({
      index: i, category, kind, size,
      x: Math.cos(ang) * RING_R,
      y: Math.sin(ang) * RING_R,
      angleDeg: (ang * 180) / Math.PI + 90,
    });
  }
  return cells;
}

/** Casillas decorativas de los brazos (no se recorren en fase 1). */
export function buildSpokes(): { wedge: BoardCell[]; fills: { d: string; color: string }[] } {
  const wedge: BoardCell[] = [];
  const fills: { d: string; color: string }[] = [];
  const colors = ['#2196f3', '#ec407a', '#ffca28', '#43a047', '#ff7043', '#8d6e63'];

  for (let s = 0; s < SECTORS; s++) {
    const wedgeIdx = s * CELLS_PER_SECTOR;
    const ang = (wedgeIdx / BOARD_SIZE) * 2 * Math.PI - Math.PI / 2;

    // franja de fondo del brazo
    const spread = (Math.PI / BOARD_SIZE) * 2.2;
    const a0 = ang - spread, a1 = ang + spread;
    const x0 = Math.cos(a0) * HUB_R, y0 = Math.sin(a0) * HUB_R;
    const x1 = Math.cos(a1) * HUB_R, y1 = Math.sin(a1) * HUB_R;
    const X0 = Math.cos(a0) * (RING_R - 14), Y0 = Math.sin(a0) * (RING_R - 14);
    const X1 = Math.cos(a1) * (RING_R - 14), Y1 = Math.sin(a1) * (RING_R - 14);
    fills.push({
      d: `M${x0.toFixed(1)} ${y0.toFixed(1)} L${X0.toFixed(1)} ${Y0.toFixed(1)} L${X1.toFixed(1)} ${Y1.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} Z`,
      color: colors[s],
    });

    // casillas del brazo
    for (let k = 1; k <= SPOKE_CELLS; k++) {
      const r = HUB_R + (RING_R - HUB_R) * (k / (SPOKE_CELLS + 1));
      wedge.push({
        index: -1, category: WEDGE_CATEGORIES[s], kind: 'spoke', size: CELL,
        x: Math.cos(ang) * r, y: Math.sin(ang) * r,
        angleDeg: (ang * 180) / Math.PI + 90,
      });
    }
  }
  return { wedge, fills };
}

export const HUB_RADIUS = HUB_R;
export const RING_RADIUS = RING_R;
