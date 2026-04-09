import type { RecentCommandHistoryEntry } from '@/models/RecentCommandHistoryEntry';

export interface RecentCommandHistoryFile {
  projects: Record<string, RecentCommandHistoryEntry[]>;
}
