import type { CommandExecutionResult } from '@/models/CommandExecutionResult';
import type { GeneratedCommand } from '@/models/GeneratedCommand';

export interface CommandRunner {
  run(command: GeneratedCommand, projectRoot: string): Promise<CommandExecutionResult>;
}
