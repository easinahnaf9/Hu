export type Language = 'bn' | 'en';

export interface VideoQualityOption {
  id: string;
  quality: 'HD' | 'SD';
  label: string;
  resolution: string;
  format: 'MP4';
  sizeBytes: number | null;
  downloadToken: string;
  streamToken: string;
}

export interface ExtractedVideoResult {
  id: string;
  sourceUrl: string;
  canonicalUrl: string;
  title: string;
  author: string;
  durationSeconds: number | null;
  thumbnailToken: string | null;
  qualities: VideoQualityOption[];
}

export interface HistoryItem {
  id: string;
  sourceUrl: string;
  title: string;
  author: string;
  durationSeconds: number | null;
  fetchedAt: number;
}
