export interface User {
  id: string
  email: string
  display_name: string | null
  created_at: string
}

export type FlowIntensity = "none" | "spotting" | "light" | "medium" | "heavy"

export type MoodType =
  | "happy"
  | "calm"
  | "energetic"
  | "focused"
  | "sad"
  | "sensitive"
  | "irritable"
  | "anxious"
  | "tired"
  | "overwhelmed"


export interface Medication {
  occurred: boolean
  note: string | null
}


export interface LogCreate {
  date: string
  flow_intensity: FlowIntensity | null
  moods: MoodType[]
  sexual_activity: boolean | null
  notes: string | null
  medication: Medication | null
}


export interface FlowEntry {
  id: string
  intensity: FlowIntensity
}

export interface Mood {
  id: string
  mood: MoodType
}

export interface SexualActivity {
  id: string
  occurred: boolean
}

export interface MedicationOutput extends Medication {
  id: string
}

export interface LogOutput {
  id: string
  date: string
  notes: string | null
  flow_entries: FlowEntry[]
  moods: Mood[]
  sexual_activity: SexualActivity[]
  medications: MedicationOutput[]
}

export type CyclePhase = "menstrual" | "follicular" | "ovulation" | "luteal"

export interface PeriodRange {
  start: string
  end: string
}

export interface Prediction {
  has_data: boolean
  today: string
  cycle_day: number | null
  current_phase: CyclePhase | null
  average_cycle_length: number
  average_period_length: number
  last_period_start: string | null
  next_period_start: string | null
  days_until_next_period: number | null
  is_late: boolean
  days_late: number
  ovulation_date: string | null
  fertile_window_start: string | null
  fertile_window_end: string | null
  confidence: "none" | "low" | "medium" | "high"
  cycles_tracked: number
  upcoming_periods: PeriodRange[]
}


export interface Share {
  id: string
  partner_email: string
  accepted: boolean
  created_at: string | null
  accepted_at: string | null
  invite_token: string
}

export interface SharedWithMe {
  id: string
  owner_id: string
  owner_email: string
  owner_display_name: string | null
  accepted_at: string | null
}

export type Regularity = "unknown" | "regular" | "somewhat_irregular" | "irregular"

export interface Insights {
  has_data: boolean
  cycles_tracked: number
  average_cycle_length: number | null
  average_period_length: number | null
  regularity: Regularity
  std_dev_days: number | null
  cycle_history: { start_date: string; length: number }[]
  top_moods: { mood: string; count: number }[]
  insight: string
}
