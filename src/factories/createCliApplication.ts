import type { CliOptions } from '@/models/CliOptions';
import { CliApplication } from '@/services/CliApplication';
import { CommandTextFormatter } from '@/services/CommandTextFormatter';
import { ConsoleOutputWriter } from '@/services/ConsoleOutputWriter';
import { EnquirerTestSelectionPrompt } from '@/services/EnquirerTestSelectionPrompt';
import { FzfTestSelectionPrompt } from '@/services/FzfTestSelectionPrompt';
import { JsonRecentCommandHistoryRepository } from '@/services/JsonRecentCommandHistoryRepository';
import { JapaStaticTestParser } from '@/services/JapaStaticTestParser';
import { NodeClipboardWriter } from '@/services/NodeClipboardWriter';
import { NodeCommandRunner } from '@/services/NodeCommandRunner';
import { TestFileScanner } from '@/services/TestFileScanner';

export function createCliApplication(options: CliOptions): CliApplication {
  return new CliApplication({
    scanner: new TestFileScanner(),
    parser: new JapaStaticTestParser(),
    prompt: createSelectionPrompt(options),
    runner: new NodeCommandRunner(),
    outputWriter: new ConsoleOutputWriter(),
    clipboardWriter: new NodeClipboardWriter(),
    historyRepository: new JsonRecentCommandHistoryRepository(),
    textOutputOnly: options.textOutputOnly,
    copyToClipboard: options.copyToClipboard,
    loadLast: options.loadLast,
    historyOnly: options.historyOnly,
    commandTextFormatter: new CommandTextFormatter(),
  });
}

function createSelectionPrompt(options: CliOptions) {
  if (options.engine === 'enquirer') {
    return new EnquirerTestSelectionPrompt();
  }

  return new FzfTestSelectionPrompt();
}
