// Fixed slots: each group has a box at a fixed place on a 3x3 grid, its items inside it.
export interface SlotItem { id: string; c: number; r: number }
export interface SlotGroup { id: string; col: number; row: number; items: SlotItem[] }
export interface SlotOptions { nodeW: number; nodeH: number; hGap: number; vGap: number; pad: number; colGap: number; rowGap: number; margin: number }
export interface Box { id: string; x: number; y: number; w: number; h: number }

export interface SlotLayout {
  width: number;
  height: number;
  boxes: Box[];
  /** Top-left corner of each item. */
  items: Map<string, { x: number; y: number }>;
}

export function slotLayout(groups: SlotGroup[], o: SlotOptions): SlotLayout {
  const sizes = groups.map((g) => {
    const cols = Math.max(...g.items.map((i) => i.c)) + 1, rows = Math.max(...g.items.map((i) => i.r)) + 1;
    return { g, w: Math.ceil(cols) * o.nodeW + (Math.ceil(cols) - 1) * o.hGap + 2 * o.pad, h: Math.ceil(rows) * o.nodeH + (Math.ceil(rows) - 1) * o.vGap + 2 * o.pad };
  });
  const colW: number[] = [], rowH: number[] = [];
  for (const s of sizes) {
    colW[s.g.col] = Math.max(colW[s.g.col] ?? 0, s.w);
    rowH[s.g.row] = Math.max(rowH[s.g.row] ?? 0, s.h);
  }
  const maxCol = Math.max(...groups.map((g) => g.col)), maxRow = Math.max(...groups.map((g) => g.row));
  const colX: number[] = [], rowY: number[] = [];
  let x = o.margin;
  for (let c = 0; c <= maxCol; c++) { colX[c] = x; if (colW[c]) x += colW[c]! + o.colGap; }
  let y = o.margin;
  for (let r = 0; r <= maxRow; r++) { rowY[r] = y; if (rowH[r]) y += rowH[r]! + o.rowGap; }
  const boxes: Box[] = [];
  const items = new Map<string, { x: number; y: number }>();
  for (const s of sizes) {
    const bx = colX[s.g.col]! + (colW[s.g.col]! - s.w) / 2, by = rowY[s.g.row]! + (rowH[s.g.row]! - s.h) / 2;
    boxes.push({ id: s.g.id, x: bx, y: by, w: s.w, h: s.h });
    for (const it of s.g.items) items.set(it.id, { x: bx + o.pad + it.c * (o.nodeW + o.hGap), y: by + o.pad + it.r * (o.nodeH + o.vGap) });
  }
  return { width: x - o.colGap + o.margin, height: y - o.rowGap + o.margin, boxes, items };
}
