import type { Landmark } from '../centrum/types';
import { bruggen } from './bruggen';
import { herenhuizen } from './herenhuizen';
import { pakhuizen } from './pakhuizen';
export type { Landmark } from '../centrum/types';
export const landmarks: Landmark[] = [...pakhuizen, ...herenhuizen, ...bruggen];
