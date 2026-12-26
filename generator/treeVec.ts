// The small mutable vector the leaf cards are drawn with (treeCards.ts, treeTwigs.ts).
// No `node:` imports and no three.js: bundled into export/tree-cards.js.

export class Vec {
  constructor(public x = 0, public y = 0, public z = 0) {}
  clone(): Vec { return new Vec(this.x, this.y, this.z); }
  set(x: number, y: number, z: number): this { this.x = x; this.y = y; this.z = z; return this; }
  add(v: Vec): this { return this.addScaledVector(v, 1); }
  sub(v: Vec): this { return this.addScaledVector(v, -1); }
  addScaledVector(v: Vec, k: number): this { return this.set(this.x + v.x * k, this.y + v.y * k, this.z + v.z * k); }
  multiply(v: Vec): this { return this.set(this.x * v.x, this.y * v.y, this.z * v.z); }
  multiplyScalar(k: number): this { return this.set(this.x * k, this.y * k, this.z * k); }
  lerp(v: Vec, t: number): this { return this.set(this.x + (v.x - this.x) * t, this.y + (v.y - this.y) * t, this.z + (v.z - this.z) * t); }
  dot(v: Vec): number { return this.x * v.x + this.y * v.y + this.z * v.z; }
  length(): number { return Math.hypot(this.x, this.y, this.z); }
  distanceTo(v: Vec): number { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  normalize(): this { return this.multiplyScalar(1 / (this.length() || 1)); }
  crossVectors(a: Vec, b: Vec): this { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
  /** Turned by `angle` about the unit vector `axis`. */
  applyAxisAngle(axis: Vec, angle: number): this {
    const c = Math.cos(angle), s = Math.sin(angle), along = this.dot(axis) * (1 - c), side = new Vec().crossVectors(axis, this);
    return this.multiplyScalar(c).addScaledVector(side, s).addScaledVector(axis, along);
  }
}
