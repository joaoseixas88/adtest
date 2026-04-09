import { CliApplication } from '@/services/CliApplication';
import { ConsoleOutputWriter } from '@/services/ConsoleOutputWriter';
import { EnquirerTestSelectionPrompt } from '@/services/EnquirerTestSelectionPrompt';
import { JapaStaticTestParser } from '@/services/JapaStaticTestParser';
import { NodeCommandRunner } from '@/services/NodeCommandRunner';
import { TestFileScanner } from '@/services/TestFileScanner';

export function createCliApplication(): CliApplication {
  return new CliApplication({
    scanner: new TestFileScanner(),
    parser: new JapaStaticTestParser(),
    prompt: new EnquirerTestSelectionPrompt(),
    runner: new NodeCommandRunner(),
    outputWriter: new ConsoleOutputWriter(),
  });
}
