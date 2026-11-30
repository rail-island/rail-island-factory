// The T 478.3 / 478.4 "Brejlovec" body geometry (vlakosimdb XML profiles, source metres from
// the left end): shared by the CD 750 / 753 / 754 liveries (cd750.ts) and the CD Cargo 753.7
// rebuild (cdCargo7537.ts), kept apart so the two modules do not import each other.
import { lerpTable } from "./dieselParts.ts";

export interface T478Geometry {
  /** Half the source canvas: Factory x = source x - centre. */
  centre: number;
  /** The source x of the left end's skin at height y (the right end mirrors). */
  endX: (y: number) => number;
  /** The plan's points from the centre line: z and the source x at that z for a height. */
  plan: (y: number) => Array<[number, number]>;
  half: (y: number) => number;
  heights: number[];
  /** The frame's ends (source x) and its plan chamfer. */
  frameEnd: number;
  frameChamfer: [number, number];
  /** The cab sections: source x where the machine room begins. */
  cabX: number;
  /** Buffer heads' faces (Factory |x|). */
  overBuffers: number;
}

/** The T 478.3 / 478.4 "Brejlovec": a square cab with a V windscreen, the roof sloping down to a headlight housing. */
export const BREJLOVEC: T478Geometry = {
  centre: 7.65,
  // XML alongz: the lower body leans out from 0.2 at 1.6 m to the cab face at 2.6 m, the roof rolls down to the face
  endX: (y) => lerpTable([[1.6, 0.2], [2.6, 0.1], [2.62, 0.0], [3.6, 0.0], [3.8, 0.3], [4.1, 1.1], [4.2, 2.1]], y),
  // XML alongy: a chamfered lower body (0.4 by 0.2 corners), a 0.1 m V cab face above 2.6 m
  plan: (y) => (y <= 2.6 + 1e-9 ? [[0, 0], [1.3, 0.087], [1.5, 0.4]] : [[0, 0], [1.3, 0.087], [1.5, 0.1]]),
  // XML alongx: vertical sides to 3.6 m, the roof rounding in to 4.2 m
  half: (y) => lerpTable([[1.6, 1.5], [3.6, 1.5], [3.8, 1.4], [4.0, 1.0], [4.2, 0.2]], y),
  heights: [1.6, 2.6, 2.62, 3.6, 3.8, 4.0, 4.1, 4.2],
  frameEnd: 0,
  frameChamfer: [0.4, 0.2],
  cabX: 1.95,
  overBuffers: 8.27,
};
