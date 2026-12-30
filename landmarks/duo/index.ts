import type { Landmark } from '../centrum/types';
import { paviljoen, rijkskantoor, vijvers } from './rijkskantoor';
export type { Landmark } from '../centrum/types';
export const landmarks: Landmark[] = [rijkskantoor, paviljoen, vijvers];
