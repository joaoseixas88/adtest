import type { CatalogTest } from '@/models/CatalogTest';
import type { GeneratedCommand } from '@/models/GeneratedCommand';

export class AceCommandBuilder {
  public build(selectedTests: CatalogTest[]): GeneratedCommand[] {
    if (selectedTests.length === 0) {
      return [];
    }

    return [this.buildCommand(selectedTests)];
  }

  private buildCommand(selectedTests: CatalogTest[]): GeneratedCommand {
    const testArguments = selectedTests.map((testCase) => `--tests=${testCase.testName}`);
    const args = ['ace', 'test', ...testArguments];

    return {
      suite: 'all',
      executable: 'node',
      args,
      displayCommand: this.buildDisplayCommand('node', args),
      multilineDisplayCommand: this.buildMultilineDisplayCommand('node', args),
    };
  }

  private buildDisplayCommand(executable: string, args: string[]): string {
    const formattedArgs = args.map((arg) => {
      const [flag, value] = arg.split('=');

      if (!value) {
        return arg;
      }

      return `${flag}="${this.escapeDoubleQuotes(value)}"`;
    });

    return [executable, ...formattedArgs].join(' ');
  }

  private buildMultilineDisplayCommand(executable: string, args: string[]): string {
    const [aceCommand, subcommand, ...optionArgs] = args;
    const commandHead = [executable, aceCommand, subcommand].join(' ');
    const lineContinuation = ' \\\n';

    if (optionArgs.length === 0) {
      return commandHead;
    }

    const formattedOptionArgs = optionArgs.map((arg) => `  ${this.formatArgument(arg)}`);

    return [commandHead, ...formattedOptionArgs].join(lineContinuation);
  }

  private formatArgument(arg: string): string {
    const [flag, value] = arg.split('=');

    if (!value) {
      return arg;
    }

    return `${flag}="${this.escapeDoubleQuotes(value)}"`;
  }

  private escapeDoubleQuotes(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }
}
