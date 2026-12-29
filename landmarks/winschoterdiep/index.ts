import type { Landmark } from '../centrum/types';
import { boumabrug } from './boumabrug';
import { gebouwen } from './gebouwen';
import { mediacentrale } from './mediacentrale';
export type { Landmark } from '../centrum/types';
export const landmarks: Landmark[] = [mediacentrale, ...gebouwen, boumabrug];
