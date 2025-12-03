
export interface ImageAsset {
  id: string;
  url: string;
  type: 'person' | 'cloth' | 'result';
  label?: string;
  base64Data?: string; // Optional cached base64 to avoid re-fetching
  boundingBox?: number[]; // [ymin, xmin, ymax, xmax] normalized 0-1000
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  personImage: string;
  clothImage: string;
  resultImage: string;
}

export enum AppStep {
  SELECT_PERSON = 1,
  SELECT_CLOTH = 2,
  GENERATING = 3,
  RESULT = 4
}

export type PresetType = 'person' | 'cloth';
