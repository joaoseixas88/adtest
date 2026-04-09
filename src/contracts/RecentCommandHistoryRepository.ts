import type { GeneratedCommand } from '@/models/GeneratedCommand';

export interface RecentCommandHistoryRepository {
  getLast(projectRoot: string): Promise<GeneratedCommand[] | null>;
  list(projectRoot: string): Promise<GeneratedCommand[][]>;
  save(projectRoot: string, commands: GeneratedCommand[]): Promise<void>;
}
