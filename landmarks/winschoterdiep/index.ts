import type { Landmark } from '../centrum/types';
import { boumabrug } from './boumabrug';
import { gebouwen } from './gebouwen';
import { mediacentrale } from './mediacentrale';
import { voetbruggen } from './voetbruggen';
export type { Landmark } from '../centrum/types';
export const landmarks: Landmark[] = [mediacentrale, ...gebouwen, boumabrug, ...voetbruggen];
