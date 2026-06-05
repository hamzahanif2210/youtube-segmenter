export interface TextAnnotation {
  id: string;
  language: string;
  languageLabel: string;
  text: string;
}

export interface Segment {
  id: string;
  start: number;
  end: number;
  category: string;
  annotations: TextAnnotation[];
  color?: string;
}

export interface SessionInfo {
  sessionId: string;
  title: string;
  duration: number;
  videoUrl: string;
}

export const LANGUAGE_OPTIONS = [
  { code: 'ur', label: 'Urdu' },
  { code: 'hi', label: 'Hindi' },
  { code: 'en', label: 'English' },
  { code: 'roman-ur', label: 'Roman Urdu' },
  { code: 'roman-hi', label: 'Roman Hindi' },
  { code: 'ar', label: 'Arabic' },
  { code: 'fa', label: 'Persian/Farsi' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'bn', label: 'Bengali' },
  { code: 'tr', label: 'Turkish' },
  { code: 'custom', label: 'Custom...' },
];

export const SEGMENT_COLORS = [
  'rgba(239, 68, 68, 0.3)',
  'rgba(59, 130, 246, 0.3)',
  'rgba(234, 179, 8, 0.3)',
  'rgba(34, 197, 94, 0.3)',
  'rgba(168, 85, 247, 0.3)',
  'rgba(249, 115, 22, 0.3)',
  'rgba(236, 72, 153, 0.3)',
  'rgba(20, 184, 166, 0.3)',
];
