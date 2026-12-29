import { readFileSync } from 'node:fs';
import { parseCssIR } from '../frontend/src/services/cssIR.js';
const cases = JSON.parse(readFileSync(0, 'utf8'));
console.log(JSON.stringify(cases.map(item => parseCssIR(item.mission, item.version ?? 1, item.code))));
