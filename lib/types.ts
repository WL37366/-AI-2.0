
export type AnalysisStatus = 'available' | 'suspected' | 'waste' | 'pending' | 'analyzing' | 'ai_generated' | 'duplicate';

export interface AnalysisResult {
  blurScore: number; // 0-1, higher is blurrier
  exposure: 'under' | 'over' | 'normal';
  subjectIntegrity: 'complete' | 'incomplete';
  compositionTilt: number; // degrees
  closedEyes?: boolean; // New: Closed eyes detection
  isDuplicate: boolean;
  reason?: string;
  recommendations?: {
    crop?: string;
    color?: string;
    lighting?: string;
    exposure?: string;
    composition?: string;
  };
  aesthetic?: {
    style?: string;
    theme?: string;
    score?: number; // 1-10
  };
  aiDetection?: {
    isAiGenerated: boolean;
    confidence: number; // 0-1
    prompt?: string; // Reverse engineered prompt
  };
  exif?: {
    camera?: string;
    lens?: string;
    iso?: string;
    aperture?: string;
    shutterSpeed?: string;
  };
}

export interface Photo {
  id: string;
  file: File;
  previewUrl: string;
  status: AnalysisStatus;
  result?: AnalysisResult;
  uploadTime: number;
  imageHash?: string; // For duplicate detection
}

export interface PhotoStats {
  total: number;
  available: number;
  suspected: number;
  waste: number;
  pending: number;
}
