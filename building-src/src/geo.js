// Shared geometry + stop table. Units are metres. One place to change if the building model changes.
export const W = 13, D = 9, H = 4.2, G = 5.6, SLAB = 0.35;
export const floorTop = n => G + (n - 1) * H;           // level n (1..7) floor surface
export const ROOF = G + 7 * H;                          // rooftop deck surface
// Physical slots (what gets lit): 0 roof, 1..7 = level 07..01, 8 ground
export const SLOT_Y = [ROOF, ...[7, 6, 5, 4, 3, 2, 1].map(floorTop), 0];
export const SLOT_H = [H, H, H, H, H, H, H, H, G];
// Scroll stops (what the visitor stops on). slot = physical floor lit for that stop.
export const STOPS = [
  { id: "roof", label: "ROOFTOP", num: "R", slot: 0, y: ROOF + 3.3, w: 1 },
  { id: "lvl7", label: "LEVEL 07", num: "07", slot: 1, y: floorTop(7) + 1.95, w: 1 },
  { id: "lvl6", label: "LEVEL 06", num: "06", slot: 2, y: floorTop(6) + 1.95, w: 1 },
  { id: "lvl5", label: "LEVEL 05", num: "05", slot: 3, y: floorTop(5) + 1.95, w: 1 },
  { id: "lvl4", label: "LEVEL 04", num: "04", slot: 4, y: floorTop(4) + 1.95, w: 1 },
  { id: "lvl3", label: "LEVEL 03", num: "03", slot: 5, y: floorTop(3) + 1.95, w: 1 },
  { id: "lvl2", label: "LEVEL 02", num: "02", slot: 6, y: floorTop(2) + 1.95, w: 1 },
  { id: "ground", label: "GROUND", num: "G", slot: 8, y: 3.1, w: 1.5 }
];
