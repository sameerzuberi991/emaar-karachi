import { create } from 'zustand';
import type { RoomId } from '../project.config';
export type Stage = 'film' | 'flying' | 'residence' | 'plate' | 'plan';
interface State {
  stage: Stage; floor: number; home: string; room: RoomId; time: number; visit: null | { floor?: number; home?: string };
  set: (p: Partial<Omit<State, 'set'>>) => void;
}
export const useApp = create<State>((set) => ({ stage: 'film', floor: 17, home: 'A', room: 'living', time: 1, visit: null, set }));
