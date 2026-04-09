import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import type { RecentCommandHistoryRepository } from '@/contracts/RecentCommandHistoryRepository';
import type { GeneratedCommand } from '@/models/GeneratedCommand';
import type { RecentCommandHistoryEntry } from '@/models/RecentCommandHistoryEntry';
import type { RecentCommandHistoryFile } from '@/models/RecentCommandHistoryFile';

export class JsonRecentCommandHistoryRepository implements RecentCommandHistoryRepository {
  public constructor(
    private readonly historyFilePath: string = getDefaultHistoryFilePath(),
    private readonly maxEntriesPerProject: number = 50
  ) {}

  public async getLast(projectRoot: string): Promise<GeneratedCommand[] | null> {
    const history = await this.readHistoryFile();
    const projectHistory = history.projects[projectRoot] ?? [];

    return projectHistory[0]?.commands ?? null;
  }

  public async list(projectRoot: string): Promise<GeneratedCommand[][]> {
    const history = await this.readHistoryFile();

    return (history.projects[projectRoot] ?? []).map((entry) => entry.commands);
  }

  public async save(projectRoot: string, commands: GeneratedCommand[]): Promise<void> {
    const history = await this.readHistoryFile();
    const projectHistory = history.projects[projectRoot] ?? [];
    const nextEntry: RecentCommandHistoryEntry = {
      commands,
      createdAt: new Date().toISOString(),
    };
    const deduplicatedHistory = projectHistory.filter((entry) => !this.areSameCommands(entry.commands, commands));

    history.projects[projectRoot] = [nextEntry, ...deduplicatedHistory].slice(0, this.maxEntriesPerProject);

    await mkdir(dirname(this.historyFilePath), { recursive: true });
    await writeFile(this.historyFilePath, JSON.stringify(history, null, 2));
  }

  private async readHistoryFile(): Promise<RecentCommandHistoryFile> {
    try {
      const content = await readFile(this.historyFilePath, 'utf8');
      const parsedContent = JSON.parse(content) as Partial<RecentCommandHistoryFile>;

      return {
        projects: parsedContent.projects ?? {},
      };
    } catch {
      return { projects: {} };
    }
  }

  private areSameCommands(left: GeneratedCommand[], right: GeneratedCommand[]): boolean {
    return JSON.stringify(left) === JSON.stringify(right);
  }
}

function getDefaultHistoryFilePath(): string {
  const configRoot = process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config');

  return join(configRoot, 'adtest', 'history.json');
}
