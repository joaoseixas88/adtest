import type { ClipboardWriter } from '@/contracts/ClipboardWriter';
import type { CommandRunner } from '@/contracts/CommandRunner';
import type { OutputWriter } from '@/contracts/OutputWriter';
import type { RecentCommandHistoryRepository } from '@/contracts/RecentCommandHistoryRepository';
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
    private readonly selectedTestIds: string[],
    private readonly errorToThrow: Error | null = null
  ) {}

  public async selectTestIds(): Promise<string[]> {
    if (this.errorToThrow) {
      throw this.errorToThrow;
    }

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

class FakeClipboardWriter implements ClipboardWriter {
  public copiedText: string | null = null;

  public async write(text: string): Promise<void> {
    this.copiedText = text;
  }
}

class FakeHistoryRepository implements RecentCommandHistoryRepository {
  public savedCommands: GeneratedCommand[][] = [];

  public constructor(private readonly storedCommands: GeneratedCommand[][] = []) {}

  public async getLast(): Promise<GeneratedCommand[] | null> {
    return this.storedCommands[0] ?? null;
  }

  public async list(): Promise<GeneratedCommand[][]> {
    return this.storedCommands;
  }

  public async save(_projectRoot: string, commands: GeneratedCommand[]): Promise<void> {
    this.savedCommands.push(commands);
  }
}

describe('CliApplication', () => {
  it('returns without running commands when no test files are found', async () => {
    const outputWriter = new MemoryOutputWriter();
    const application = new CliApplication({
      scanner: new FakeScanner([]),
      parser: new FakeParser({}),
      prompt: new FakePrompt([]),
      runner: new FakeRunner(),
      outputWriter,
      historyRepository: new FakeHistoryRepository(),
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
    const runner = new FakeRunner(['all']);
    const historyRepository = new FakeHistoryRepository();
    const application = new CliApplication({
      scanner: new FakeScanner(files),
      parser: new FakeParser(parsedFiles),
      prompt: new FakePrompt([
        'tests/functional/auth/auth-controller.spec.ts::Auth controller::should authenticate',
        'tests/unit/helpers/string.test.ts::::should trim strings',
      ]),
      runner,
      outputWriter,
      historyRepository,
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(1);
    expect(runner.executedSuites).toEqual(['all']);
    expect(historyRepository.savedCommands).toHaveLength(1);
    expect(outputWriter.lines).toEqual(
      expect.arrayContaining([
        'Comandos gerados:',
        'node ace test --tests="should authenticate" --tests="should trim strings"',
        'Resumo da execução:',
        'Seleção: falha (exit code 1)',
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
      prompt: new FakePrompt([], new Error('cancelled')),
      runner: new FakeRunner(),
      outputWriter,
      historyRepository: new FakeHistoryRepository(),
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(0);
    expect(outputWriter.lines).toContain('Seleção cancelada.');
  });

  it('prints commands without executing them when text output mode is enabled', async () => {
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
    const runner = new FakeRunner();
    const application = new CliApplication({
      scanner: new FakeScanner(files),
      parser: new FakeParser(parsedFiles),
      prompt: new FakePrompt(['tests/functional/auth/auth-controller.spec.ts::Auth controller::should authenticate']),
      runner,
      outputWriter,
      textOutputOnly: true,
      historyRepository: new FakeHistoryRepository(),
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(0);
    expect(runner.executedSuites).toEqual([]);
    expect(outputWriter.lines).toEqual([
      [
        'node ace test',
        '  --tests="should authenticate"',
      ].join(' \\\n'),
    ]);
  });

  it('copies commands to the clipboard without executing them when copy mode is enabled', async () => {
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
    const runner = new FakeRunner();
    const clipboardWriter = new FakeClipboardWriter();
    const application = new CliApplication({
      scanner: new FakeScanner(files),
      parser: new FakeParser(parsedFiles),
      prompt: new FakePrompt(['tests/functional/auth/auth-controller.spec.ts::Auth controller::should authenticate']),
      runner,
      outputWriter,
      clipboardWriter,
      copyToClipboard: true,
      historyRepository: new FakeHistoryRepository(),
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(0);
    expect(runner.executedSuites).toEqual([]);
    expect(outputWriter.lines).toEqual(['Comandos copiados para o clipboard.']);
    expect(clipboardWriter.copiedText).toBe(
      [
        'node ace test',
        '  --tests="should authenticate"',
      ].join(' \\\n')
    );
  });

  it('executes the last stored command when loadLast mode is enabled', async () => {
    const storedCommands: GeneratedCommand[] = [
      {
        suite: 'all',
        executable: 'node',
        args: ['ace', 'test', '--tests=should authenticate'],
        displayCommand: 'node ace test --tests="should authenticate"',
        multilineDisplayCommand: ['node ace test', '  --tests="should authenticate"'].join(' \\\n'),
      },
    ];
    const outputWriter = new MemoryOutputWriter();
    const runner = new FakeRunner();
    const application = new CliApplication({
      scanner: new FakeScanner([]),
      parser: new FakeParser({}),
      prompt: new FakePrompt([]),
      runner,
      outputWriter,
      historyRepository: new FakeHistoryRepository([storedCommands]),
      loadLast: true,
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(0);
    expect(runner.executedSuites).toEqual(['all']);
  });

  it('uses only recent history tests when history mode is enabled', async () => {
    const outputWriter = new MemoryOutputWriter();
    const runner = new FakeRunner();
    const prompt = new FakePrompt(['history::should trim strings']);
    const application = new CliApplication({
      scanner: new FakeScanner([]),
      parser: new FakeParser({}),
      prompt,
      runner,
      outputWriter,
      historyRepository: new FakeHistoryRepository([
        [
          {
            suite: 'all',
            executable: 'node',
            args: ['ace', 'test', '--tests=should authenticate', '--tests=should trim strings'],
            displayCommand: '',
            multilineDisplayCommand: '',
          },
        ],
      ]),
      historyOnly: true,
    });

    const exitCode = await application.run('/project');

    expect(exitCode).toBe(0);
    expect(runner.executedSuites).toEqual(['all']);
    expect(outputWriter.lines).toEqual(
      expect.arrayContaining(['node ace test --tests="should trim strings"'])
    );
  });
});
