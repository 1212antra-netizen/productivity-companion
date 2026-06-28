export type Priority = "High" | "Medium" | "Low";

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  deadline: string; // ISO string or Date string
  completed: boolean;
  
  // AI scheduling fields
  suggestedStartTime?: string; // HH:MM or YYYY-MM-DD HH:MM
  suggestedDurationMinutes?: number;
  aiReasoning?: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  deadline?: string;
  targetFrequency?: string; // e.g. "Daily", "Weekly", "One-time"
  completed: boolean;
  subtasksCount?: number;
  completedSubtasksCount?: number;
}

export interface Habit {
  id: string;
  title: string;
  frequency: "Daily" | "Weekly";
  streak: number;
  lastCompletedDate?: string; // YYYY-MM-DD
  history: string[]; // List of completed dates YYYY-MM-DD
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  speechText?: string;
  timestamp: string;
}

export interface AIRecommendation {
  type: "warning" | "tip" | "encouragement";
  text: string;
  actionLabel?: string;
}
