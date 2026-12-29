import type { Landmark } from '../centrum/types';
import { oosterpoort } from './oosterpoort';
import { schouwburg } from './schouwburg';
export type { Landmark } from '../centrum/types';
export const landmarks: Landmark[] = [oosterpoort, schouwburg];
