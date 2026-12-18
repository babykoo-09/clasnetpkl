import { getYearBatches } from '../data/mockInfo';
import { INITIAL_MOCK_WORKS } from '../data/mockWorks';
import { Batch, Work } from '../types/prakerin';

export function getSampleWorks(): Work[] {
  return INITIAL_MOCK_WORKS;
}

export function getBatches(): Batch[] {
  return getYearBatches();
}
