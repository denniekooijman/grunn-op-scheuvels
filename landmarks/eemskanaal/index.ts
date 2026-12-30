import type { Landmark } from '../centrum/types';
import { berlagebrug } from './berlagebrug';
import { oosterhavenbrug } from './oosterhavenbrug';
export type { Landmark } from '../centrum/types';
export const landmarks: Landmark[] = [oosterhavenbrug, berlagebrug];
