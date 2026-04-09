import type { TestSelectionPrompt } from '@/contracts/TestSelectionPrompt';
import type { CatalogFile } from '@/models/CatalogFile';
import type { CatalogTest } from '@/models/CatalogTest';
import { FzfLikeAutocompletePrompt } from '@/services/FzfLikeAutocompletePrompt';

interface PromptChoice {
  name: string;
  message: string;
}

interface SearchablePromptOptions {
  name: string;
  type: 'autocomplete';
  message: string;
  multiple: true;
  footer: string;
  choices: PromptChoice[];
  suggest(input: string, choices: PromptChoice[]): PromptChoice[];
}

interface PromptRunner {
  prompt(options: SearchablePromptOptions): Promise<string[]>;
}

class EnquirerPromptRunner implements PromptRunner {
  public async prompt(options: SearchablePromptOptions): Promise<string[]> {
    const prompt = new FzfLikeAutocompletePrompt(options);

    return prompt.run() as Promise<string[]>;
  }
}

export class EnquirerTestSelectionPrompt implements TestSelectionPrompt {
  public constructor(private readonly promptRunner: PromptRunner = new EnquirerPromptRunner()) {}

  public async selectFilePaths(files: CatalogFile[]): Promise<string[]> {
    return this.promptRunner.prompt(
      this.createPromptOptions(
        'selectedFilePaths',
        'Selecione os arquivos de teste',
        files.map((file) => ({
          name: file.filePath,
          message: `${file.label} (${file.testCount} testes)`,
        }))
      )
    );
  }

  public async selectTestIds(tests: CatalogTest[]): Promise<string[]> {
    return this.promptRunner.prompt(
      this.createPromptOptions(
        'selectedTestIds',
        'Selecione os testes',
        tests.map((testCase) => ({
          name: testCase.id,
          message: testCase.label,
        }))
      )
    );
  }

  private createPromptOptions(
    name: string,
    message: string,
    choices: PromptChoice[]
  ): SearchablePromptOptions {
    return {
      name,
      type: 'autocomplete',
      message,
      multiple: true,
      footer: 'Digite para filtrar. Use Alt+J/Alt+K para navegar, Tab ou espaço para marcar e enter para confirmar.',
      choices,
      suggest: (input, availableChoices) => this.filterChoices(input, availableChoices),
    };
  }

  private filterChoices(input: string, choices: PromptChoice[]): PromptChoice[] {
    const normalizedTerms = this.normalizeInput(input).split(' ').filter(Boolean);

    if (normalizedTerms.length === 0) {
      return choices;
    }

    return choices.filter((choice) => {
      const normalizedMessage = this.normalizeInput(choice.message);

      return normalizedTerms.every((term) => normalizedMessage.includes(term));
    });
  }

  private normalizeInput(value: string): string {
    return value.trim().toLowerCase();
  }
}
