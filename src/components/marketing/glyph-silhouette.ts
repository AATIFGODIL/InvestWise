/**
 * Where the hero's glyph is on screen, for the liquid trail to wrap it.
 *
 * `MarketSculpture` (with `trailReactive`) writes this every frame: the
 * glyph's outline projected to client px as it turns, leans and jiggles, and
 * `amount`, a loose spring that snaps toward 1 while the pointer is on the
 * glyph and back to 0 when it leaves. `MouseTrail` reads it to grow a blob of
 * goo round the glyph's own shape. Plain shared state: both run in rAF loops,
 * and going through React would be a render per frame for nothing.
 */
export const glyphSilhouette: { points: number[]; amount: number } = {
  points: [],
  amount: 0,
};
