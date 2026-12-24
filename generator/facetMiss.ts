// A cheap first test for the noses' placers, which look for the facets a point seen flat falls on
// (cd844Nose.ts, cnBlueArrowNose.ts, ...): almost every facet is nowhere near it, and working out its
// barycentric coordinates was most of such a car's build. No `node:` imports.

/**
 * Whether (u, v) is clear of a triangle's bounding box, given the corners' u and v. The margin is far
 * wider than the placers' own tolerance on the coordinates (1e-6 of the triangle), so a facet this
 * rejects is one they would have rejected: the same facet is found, and the same bytes come out.
 */
export function facetMisses(u: number, v: number, u0: number, v0: number, u1: number, v1: number, u2: number, v2: number): boolean {
  const lu = Math.min(u0, u1, u2), hu = Math.max(u0, u1, u2), lv = Math.min(v0, v1, v2), hv = Math.max(v0, v1, v2);
  const mu = (hu - lu) * 1e-3 + 1e-6, mv = (hv - lv) * 1e-3 + 1e-6;
  return u < lu - mu || u > hu + mu || v < lv - mv || v > hv + mv;
}
