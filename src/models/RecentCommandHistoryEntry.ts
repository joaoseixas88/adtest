import type { GeneratedCommand } from '@/models/GeneratedCommand';

export interface RecentCommandHistoryEntry {
  commands: GeneratedCommand[];
  createdAt: string;
}
