import { ExpressionType } from './types';

export const EXPRESSION_LIST = [
  { id: ExpressionType.HAPPY, label: '开心', emoji: '😊' },
  { id: ExpressionType.SAD, label: '悲伤', emoji: '😢' },
  { id: ExpressionType.ANGRY, label: '愤怒', emoji: '😡' },
  { id: ExpressionType.SURPRISED, label: '惊讶', emoji: '😲' },
  { id: ExpressionType.FEARFUL, label: '恐惧', emoji: '😱' },
  { id: ExpressionType.DISGUSTED, label: '厌恶', emoji: '🤢' },
  { id: ExpressionType.NEUTRAL, label: '平静', emoji: '😐' },
  { id: ExpressionType.SMUG, label: '得意', emoji: '😏' },
  { id: ExpressionType.SHY, label: '害羞', emoji: '😳' },
  { id: ExpressionType.TIRED, label: '疲惫', emoji: '😫' },
];

export const INTENSITY_MARKS = [
  { value: 0, label: '微弱' },
  { value: 50, label: '明显' },
  { value: 100, label: '夸张' },
];
