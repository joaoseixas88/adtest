import type { GeneratedCommand } from '@/models/GeneratedCommand';

export class CommandTextFormatter {
  public format(commands: GeneratedCommand[]): string {
    return commands.map((command) => command.multilineDisplayCommand).join('\n\n');
  }
}
