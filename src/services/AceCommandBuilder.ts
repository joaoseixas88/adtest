import type { CatalogTest } from '@/models/CatalogTest';
import type { GeneratedCommand } from '@/models/GeneratedCommand';

export class AceCommandBuilder {
  public build(selectedTests: CatalogTest[]): GeneratedCommand[] {
    const testsBySuite = this.groupTestsBySuite(selectedTests);

    return [...testsBySuite.entries()]
      .sort(([leftSuite], [rightSuite]) => leftSuite.localeCompare(rightSuite))
      .map(([suite, tests]) => this.buildCommandForSuite(suite, tests));
  }

  private buildCommandForSuite(suite: string, selectedTests: CatalogTest[]): GeneratedCommand {
    const fileArguments = [...new Set(selectedTests.map((testCase) => testCase.filePath))]
      .sort((left, right) => left.localeCompare(right))
      .map((filePath) => `--files=${filePath}`);
    const testArguments = selectedTests.map((testCase) => `--tests=${testCase.testName}`);
    const args = ['ace', 'test', suite, ...fileArguments, ...testArguments];

    return {
      suite,
      executable: 'node',
      args,
      displayCommand: this.buildDisplayCommand('node', args),
    };
  }

  private groupTestsBySuite(selectedTests: CatalogTest[]): Map<string, CatalogTest[]> {
    return selectedTests.reduce((testsBySuite, testCase) => {
      const suiteTests = testsBySuite.get(testCase.suite) ?? [];

      suiteTests.push(testCase);
      testsBySuite.set(testCase.suite, suiteTests);

      return testsBySuite;
    }, new Map<string, CatalogTest[]>());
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

  private escapeDoubleQuotes(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }
}
