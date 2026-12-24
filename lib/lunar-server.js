// Server-side lunar wrapper for CommonJS library
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

const lunar = require('./lunar-dist/index.js');

export const Solar = lunar.Solar;
export const Lunar = lunar.Lunar;
