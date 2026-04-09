import type { CatalogTest } from '@/models/CatalogTest';
import { EnquirerTestSelectionPrompt } from '@/services/EnquirerTestSelectionPrompt';

interface CapturedPromptChoice {
  name: string;
  message: string;
  role?: 'heading';
}

interface CapturedPromptOptions {
  name: string;
  type: string;
  message: string;
  multiple: boolean;
  footer: string;
  choices: CapturedPromptChoice[];
  suggest(input: string, choices: CapturedPromptChoice[]): CapturedPromptChoice[];
}

class FakePromptRunner {
  public capturedOptions: CapturedPromptOptions | null = null;

  public constructor(private readonly response: string[]) {}

  public async prompt(options: CapturedPromptOptions): Promise<string[]> {
    this.capturedOptions = options;

    return this.response;
  }
}

describe('EnquirerTestSelectionPrompt', () => {
  it('builds a single hierarchical prompt with files, groups and tests', async () => {
    const tests: CatalogTest[] = [
      {
        id: 'tests/functional/contracts/a.spec.ts::Auth controller::should authenticate',
        filePath: 'tests/functional/contracts/a.spec.ts',
        suite: 'functional',
        groupName: 'Auth controller',
        testName: 'should authenticate',
        label: 'functional / Auth controller / should authenticate',
      },
      {
        id: 'tests/functional/contracts/a.spec.ts::::should run without group',
        filePath: 'tests/functional/contracts/a.spec.ts',
        suite: 'functional',
        groupName: null,
        testName: 'should run without group',
        label: 'functional / Sem grupo / should run without group',
      },
      {
        id: 'tests/functional/contracts/b.spec.ts::Session controller::should revoke session',
        filePath: 'tests/functional/contracts/b.spec.ts',
        suite: 'functional',
        groupName: 'Session controller',
        testName: 'should revoke session',
        label: 'functional / Session controller / should revoke session',
      },
    ];
    const promptRunner = new FakePromptRunner([
      'tests/functional/contracts/a.spec.ts::Auth controller::should authenticate',
    ]);
    const prompt = new EnquirerTestSelectionPrompt(promptRunner);

    const selectedTestIds = await prompt.selectTestIds(tests);

    expect(selectedTestIds).toEqual([
      'tests/functional/contracts/a.spec.ts::Auth controller::should authenticate',
    ]);
    expect(promptRunner.capturedOptions).toMatchObject({
      name: 'selectedTestIds',
      type: 'autocomplete',
      multiple: true,
      message: 'Selecione os testes',
    });
    expect(promptRunner.capturedOptions?.choices).toMatchObject([
      {
        name: 'heading:file:tests/functional/contracts/a.spec.ts',
        message: 'tests/functional/contracts/a.spec.ts',
        role: 'heading',
      },
      {
        name: 'heading:group:tests/functional/contracts/a.spec.ts:Auth controller',
        message: '  Auth controller',
        role: 'heading',
      },
      {
        name: 'tests/functional/contracts/a.spec.ts::Auth controller::should authenticate',
        message: '    should authenticate',
      },
      {
        name: 'tests/functional/contracts/a.spec.ts::::should run without group',
        message: '    should run without group',
      },
      {
        name: 'heading:file:tests/functional/contracts/b.spec.ts',
        message: 'tests/functional/contracts/b.spec.ts',
        role: 'heading',
      },
      {
        name: 'heading:group:tests/functional/contracts/b.spec.ts:Session controller',
        message: '  Session controller',
        role: 'heading',
      },
      {
        name: 'tests/functional/contracts/b.spec.ts::Session controller::should revoke session',
        message: '    should revoke session',
      },
    ]);
  });

  it('keeps parent headings visible when filtering matching tests', async () => {
    const tests: CatalogTest[] = [
      {
        id: 'tests/functional/contracts/a.spec.ts::Auth controller::should reject invalid credentials',
        filePath: 'tests/functional/contracts/a.spec.ts',
        suite: 'functional',
        groupName: 'Auth controller',
        testName: 'should reject invalid credentials',
        label: 'functional / Auth controller / should reject invalid credentials',
      },
      {
        id: 'tests/functional/contracts/b.spec.ts::Session controller::should revoke session',
        filePath: 'tests/functional/contracts/b.spec.ts',
        suite: 'functional',
        groupName: 'Session controller',
        testName: 'should revoke session',
        label: 'functional / Session controller / should revoke session',
      },
    ];
    const promptRunner = new FakePromptRunner([]);
    const prompt = new EnquirerTestSelectionPrompt(promptRunner);

    await prompt.selectTestIds(tests);

    const filteredChoices = promptRunner.capturedOptions?.suggest(
      'reject credentials',
      promptRunner.capturedOptions.choices
    );

    expect(filteredChoices).toMatchObject([
      {
        name: 'heading:file:tests/functional/contracts/a.spec.ts',
        message: 'tests/functional/contracts/a.spec.ts',
        role: 'heading',
      },
      {
        name: 'heading:group:tests/functional/contracts/a.spec.ts:Auth controller',
        message: '  Auth controller',
        role: 'heading',
      },
      {
        name: 'tests/functional/contracts/a.spec.ts::Auth controller::should reject invalid credentials',
        message: '    should reject invalid credentials',
      },
    ]);
  });
});
