import type { CommandRunner } from '@/contracts/CommandRunner';
import type { OutputWriter } from '@/contracts/OutputWriter';
import type { TestSelectionPrompt } from '@/contracts/TestSelectionPrompt';
import type { GeneratedCommand } from '@/models/GeneratedCommand';
import type { ParsedTestFile } from '@/models/ParsedTestFile';
import type { TestFile } from '@/models/TestFile';
import { CliApplication } from '@/services/CliApplication';

class FakeScanner {
  public constructor(private readonly files: TestFile[]) {}

  public async scan(): Promise<TestFile[]> {
    return this.files;
  }
}

class FakeParser {
  public constructor(private readonly parsedFilesByPath: Record<string, ParsedTestFile>) {}

  public async parse(_projectRoot: string, testFile: TestFile): Promise<ParsedTestFile> {
    return this.parsedFilesByPath[testFile.filePath];
  }
}

class FakePrompt implements TestSelectionPrompt {
  public constructor(
    private readonly selectedFilePaths: string[],
    private readonly selectedTestIds: string[],
    private readonly errorToThrow: Error | null = null
  ) {}

  public async selectFilePaths(): Promise<string[]> {
    if (this.errorToThrow) {
      throw this.errorToThrow;
    }

    return this.selectedFilePaths;
  }

  public async selectTestIds(): Promise<string[]> {
    return this.selectedTestIds;
  }
}

class FakeRunner implements CommandRunner {
  public readonly executedSuites: string[] = [];

  public constructor(private readonly failingSuites: string[] = []) {}

  public async run(command: GeneratedCommand, _projectRoot: string) {
    this.executedSuites.push(command.suite);

    return {
      command,
      exitCode: this.failingSuites.includes(command.suite) ? 1 : 0,
      succeeded: !this.failingSuites.includes(command.suite),
    };
  }
}

class MemoryOutputWriter implements OutputWriter {
  public readonly lines: string[] = [];

  public writeLine(message: string): void {
    this.lines.push(message);
  }
}

describe('CliApplication', () => {
  it('returns without running commands when no test files are found', async () => {
    const outputWriter = new MemoryOutputWriter();
    const application = new CliApplication({
      scanner: new FakeScanner([]),
      parser: new FakeParser({}),
      prompt: new FakePrompt([], []),
      runner: new FakeRunner(),
      outputWriter,
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(0);
    expect(outputWriter.lines).toContain('Nenhum arquivo de teste foi encontrado.');
  });

  it('executes one command per suite and reports partial failures at the end', async () => {
    const files: TestFile[] = [
      { filePath: 'tests/functional/auth/auth-controller.spec.ts', suite: 'functional' },
      { filePath: 'tests/unit/helpers/string.test.ts', suite: 'unit' },
    ];
    const parsedFiles: Record<string, ParsedTestFile> = {
      'tests/functional/auth/auth-controller.spec.ts': {
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groups: [
          {
            name: 'Auth controller',
            tests: [{ name: 'should authenticate' }],
          },
        ],
        ungroupedTests: [],
      },
      'tests/unit/helpers/string.test.ts': {
        filePath: 'tests/unit/helpers/string.test.ts',
        suite: 'unit',
        groups: [],
        ungroupedTests: [{ name: 'should trim strings' }],
      },
    };
    const outputWriter = new MemoryOutputWriter();
    const runner = new FakeRunner(['unit']);
    const application = new CliApplication({
      scanner: new FakeScanner(files),
      parser: new FakeParser(parsedFiles),
      prompt: new FakePrompt(
        files.map((file) => file.filePath),
        [
          'tests/functional/auth/auth-controller.spec.ts::Auth controller::should authenticate',
          'tests/unit/helpers/string.test.ts::::should trim strings',
        ]
      ),
      runner,
      outputWriter,
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(1);
    expect(runner.executedSuites).toEqual(['functional', 'unit']);
    expect(outputWriter.lines).toEqual(
      expect.arrayContaining([
        'Comandos gerados:',
        'node ace test functional --files="tests/functional/auth/auth-controller.spec.ts" --tests="should authenticate"',
        'node ace test unit --files="tests/unit/helpers/string.test.ts" --tests="should trim strings"',
        'Resumo da execução:',
        'Suíte functional: sucesso',
        'Suíte unit: falha (exit code 1)',
      ])
    );
  });

  it('returns cleanly when the interactive selection is cancelled', async () => {
    const files: TestFile[] = [
      { filePath: 'tests/functional/auth/auth-controller.spec.ts', suite: 'functional' },
    ];
    const parsedFiles: Record<string, ParsedTestFile> = {
      'tests/functional/auth/auth-controller.spec.ts': {
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groups: [
          {
            name: 'Auth controller',
            tests: [{ name: 'should authenticate' }],
          },
        ],
        ungroupedTests: [],
      },
    };
    const outputWriter = new MemoryOutputWriter();
    const application = new CliApplication({
      scanner: new FakeScanner(files),
      parser: new FakeParser(parsedFiles),
      prompt: new FakePrompt([], [], new Error('cancelled')),
      runner: new FakeRunner(),
      outputWriter,
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(0);
    expect(outputWriter.lines).toContain('Seleção cancelada.');
  });
});
