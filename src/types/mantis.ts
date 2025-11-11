// src/types/mantis.ts
export interface TOTPResult {
  device_id: number;
  timestamp: number;
  datetime: string;
  codes: {
    anterior: string;
    actual: string;
    siguiente: string;
  };
  time_remaining_seconds: number;
  time_remaining_minutes: number;
  step_size_hours: number;
  device_secret_preview: string;
  mode: 'NORMAL' | 'EMERGENCY';
  reference_number?: string;
  reconstructed_timestamp?: number;
}

export interface ValidationResult {
  isValid: boolean;
  windowOffset?: number;
  currentCodes?: {
    anterior: string;
    actual: string;
    siguiente: string;
  };
}