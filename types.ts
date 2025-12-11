export enum ExpressionType {
  HAPPY = 'Happy (开心)',
  SAD = 'Sad (悲伤)',
  ANGRY = 'Angry (愤怒)',
  SURPRISED = 'Surprised (惊讶)',
  FEARFUL = 'Fearful (恐惧)',
  DISGUSTED = 'Disgusted (厌恶)',
  NEUTRAL = 'Neutral (平静)',
  SMUG = 'Smug (得意)',
  SHY = 'Shy (害羞)',
  TIRED = 'Tired (疲惫)',
}

export interface GenerationConfig {
  expressions: ExpressionType[];
  intensities: number[]; // Array matching expressions order
  promptModifier: string; // Optional user text
}

export interface ProcessingState {
  isUploading: boolean;
  isGenerating: boolean;
  error: string | null;
}
