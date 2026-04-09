import type { GeneratedCommand } from '@/models/GeneratedCommand';

export interface CommandExecutionResult {
  command: GeneratedCommand;
  exitCode: number;
  succeeded: boolean;
}
