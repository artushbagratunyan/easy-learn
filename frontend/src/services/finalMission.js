import { byteLength, MAX_BODY_BYTES, MAX_CODE_BYTES } from './checkApi.js';

export const finalParts = ['html', 'css', 'javascript', 'python'];
export function parseFinalParts(code) {
  const value = JSON.parse(code);
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 4 ||
      !finalParts.every(p => typeof value[p] === 'string' && value[p].trim())) throw new Error('Invalid final starter');
  return Object.fromEntries(finalParts.map(p => [p, value[p]]));
}
export function finalSizeValid(parts) {
  const code = JSON.stringify(parts);
  return finalParts.every(p => parts[p].trim() && byteLength(parts[p]) <= (['javascript', 'python'].includes(p) ? 8192 : MAX_CODE_BYTES)) &&
    byteLength(code) <= MAX_CODE_BYTES && byteLength(JSON.stringify({ content_version: 1, code })) <= MAX_BODY_BYTES;
}
export function journeyComplete(progress, version = 1) {
  return progress?.missions.length === 29 && progress.worlds.length === 4 &&
    finalParts.every(p => progress.worlds.some(w => w.track === p && w.completed === 7 && w.published_total === 7)) &&
    progress.missions.every(m => m.state === 'completed') &&
    progress.missions.some(m => m.mission_id === 'final-01' && m.content_version === version);
}
