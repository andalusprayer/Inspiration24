export type SidebarTab = 'chat' | 'research' | 'creative' | 'analysis';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  thinking?: boolean;
  groundingChunks?: any[];
}

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
export type ExtendedAspectRatio = AspectRatio | "2:3" | "3:2" | "21:9";
export type ImageSize = "1K" | "2K" | "4K";

export enum ResearchMode {
  Search = 'Search',
  Maps = 'Maps',
  Fast = 'Fast Answers'
}

export enum CreativeMode {
  Video = 'Video (Veo)',
  Image = 'Image Gen',
  TTS = 'Text-to-Speech'
}

export enum AnalysisMode {
  Visual = 'Visual (Image/Video)',
  Audio = 'Audio Transcription'
}