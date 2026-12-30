// How much the phone is asked to draw. Kept on the device; none of it changes how the game plays.
export const view = { detail: 1, dust: 1, light: 1, gore: 1, life: 1, fps: 60, scenes: true };
export const PRESETS = {
  old: ['Smooth', 'Older or slower phones', { detail: 0.3, dust: 0.2, light: 0.3, gore: 0.4, life: 0, fps: 30, scenes: false }],
  mid: ['Balanced', 'Most phones', { detail: 0.7, dust: 0.6, light: 1, gore: 0.8, life: 1, fps: 60, scenes: true }],
  best: ['Best', 'Newer phones', { detail: 1, dust: 1, light: 1, gore: 1, life: 1, fps: 60, scenes: true }],
};
export const DIALS = { detail: ['Sharpness', 'The biggest help if it is slow'], dust: ['Dust', 'Trails and fighting'], light: ['Glow', 'Torches, shadows, spells'], gore: ['Fallen troops', 'Bodies and blood'], life: ['Moving details', 'Flags, animals, smoke'] };
let keepIt = () => {};
export function load(store) {
  keepIt = () => store.set('view', JSON.stringify(view));
  try { const s = JSON.parse(store.get('view', '{}')) || {}; for (const k in DIALS) if (s[k] >= 0 && s[k] <= 1) view[k] = s[k]; if (s.fps === 30) view.fps = 30; if (s.scenes === false) view.scenes = false; } catch { /* as it comes */ }
}
export function set(k, v) { view[k] = v; keepIt(); }
export function preset(k) { Object.assign(view, PRESETS[k][2]); keepIt(); }
export const chosen = () => Object.keys(PRESETS).find(k => Object.entries(PRESETS[k][2]).every(([a, b]) => view[a] === b)) || '';
export const sharp = d => Math.max(1, d * (0.5 + 0.5 * view.detail)); // screen pixels per point
