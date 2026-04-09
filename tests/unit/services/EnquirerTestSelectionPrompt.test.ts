import type { CatalogFile } from '@/models/CatalogFile';
import type { CatalogTest } from '@/models/CatalogTest';
import { EnquirerTestSelectionPrompt } from '@/services/EnquirerTestSelectionPrompt';

interface CapturedPromptChoice {
  name: string;
  message: string;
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
  it('uses autocomplete with search support for file selection', async () => {
    const files: CatalogFile[] = [
      {
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        testCount: 4,
        label: 'functional / tests/functional/auth/auth-controller.spec.ts',
      },
      {
        filePath: 'tests/unit/helpers/string.test.ts',
        suite: 'unit',
        testCount: 1,
        label: 'unit / tests/unit/helpers/string.test.ts',
      },
    ];
    const promptRunner = new FakePromptRunner(['tests/functional/auth/auth-controller.spec.ts']);
    const prompt = new EnquirerTestSelectionPrompt(promptRunner);

    const selectedFilePaths = await prompt.selectFilePaths(files);

    expect(selectedFilePaths).toEqual(['tests/functional/auth/auth-controller.spec.ts']);
    expect(promptRunner.capturedOptions).toMatchObject({
      name: 'selectedFilePaths',
      type: 'autocomplete',
      multiple: true,
      message: 'Selecione os arquivos de teste',
    });
    expect(promptRunner.capturedOptions?.footer).toContain('Digite para filtrar');
    expect(promptRunner.capturedOptions?.footer).toContain('Alt+J');
    expect(promptRunner.capturedOptions?.footer).toContain('Alt+K');
    expect(promptRunner.capturedOptions?.footer).toContain('Tab');
    expect(promptRunner.capturedOptions?.choices).toEqual([
      {
        name: 'tests/functional/auth/auth-controller.spec.ts',
        message: 'functional / tests/functional/auth/auth-controller.spec.ts (4 testes)',
      },
      {
        name: 'tests/unit/helpers/string.test.ts',
        message: 'unit / tests/unit/helpers/string.test.ts (1 testes)',
      },
    ]);

    const filteredChoices = promptRunner.capturedOptions?.suggest('functional auth',
      promptRunner.capturedOptions.choices);

    expect(filteredChoices).toEqual([
      {
        name: 'tests/functional/auth/auth-controller.spec.ts',
        message: 'functional / tests/functional/auth/auth-controller.spec.ts (4 testes)',
      },
    ]);
  });

  it('uses autocomplete with search support for test selection', async () => {
    const tests: CatalogTest[] = [
      {
        id: 'tests/functional/auth/auth-controller.spec.ts::Auth controller::should authenticate',
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groupName: 'Auth controller',
        testName: 'should authenticate',
        label: 'functional / Auth controller / should authenticate',
      },
      {
        id: 'tests/functional/auth/auth-controller.spec.ts::Auth controller::should reject invalid credentials',
        filePath: 'tests/functional/auth/auth-controller.spec.ts',
        suite: 'functional',
        groupName: 'Auth controller',
        testName: 'should reject invalid credentials',
        label: 'functional / Auth controller / should reject invalid credentials',
      },
    ];
    const promptRunner = new FakePromptRunner([
      'tests/functional/auth/auth-controller.spec.ts::Auth controller::should authenticate',
    ]);
    const prompt = new EnquirerTestSelectionPrompt(promptRunner);

    const selectedTestIds = await prompt.selectTestIds(tests);

    expect(selectedTestIds).toEqual([
      'tests/functional/auth/auth-controller.spec.ts::Auth controller::should authenticate',
    ]);
    expect(promptRunner.capturedOptions).toMatchObject({
      name: 'selectedTestIds',
      type: 'autocomplete',
      multiple: true,
      message: 'Selecione os testes',
    });

    const filteredChoices = promptRunner.capturedOptions?.suggest('reject credentials',
      promptRunner.capturedOptions.choices);

    expect(filteredChoices).toEqual([
      {
        name: 'tests/functional/auth/auth-controller.spec.ts::Auth controller::should reject invalid credentials',
        message: 'functional / Auth controller / should reject invalid credentials',
      },
    ]);
  });

});
