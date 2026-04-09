import type { TestSelectionPrompt } from '@/contracts/TestSelectionPrompt';
import type { CatalogTest } from '@/models/CatalogTest';
import { FzfLikeAutocompletePrompt } from '@/services/FzfLikeAutocompletePrompt';

interface PromptChoice {
  name: string;
  message: string;
  role?: 'heading';
  searchText?: string;
  parentHeadingNames?: string[];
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

  public async selectTestIds(tests: CatalogTest[]): Promise<string[]> {
    return this.promptRunner.prompt(
      this.createPromptOptions(
        'selectedTestIds',
        'Selecione os testes',
        this.buildHierarchicalChoices(tests)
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

  private buildHierarchicalChoices(tests: CatalogTest[]): PromptChoice[] {
    const testsByFile = this.groupTestsByFile(tests);
    const filePaths = [...testsByFile.keys()].sort((left, right) => left.localeCompare(right));

    return filePaths.flatMap((filePath) => this.buildChoicesForFile(filePath, testsByFile.get(filePath) ?? []));
  }

  private buildChoicesForFile(filePath: string, tests: CatalogTest[]): PromptChoice[] {
    const fileHeadingName = `heading:file:${filePath}`;
    const groupedTests = this.groupTestsByGroup(tests);
    const groupNames = [...groupedTests.keys()].sort((left, right) => this.compareGroupNames(left, right));
    const groupedChoices = groupNames.flatMap((groupName) => {
      if (groupName === null) {
        return this.buildUngroupedChoices(fileHeadingName, filePath, groupedTests.get(groupName) ?? []);
      }

      return this.buildGroupedChoices(fileHeadingName, filePath, groupName, groupedTests.get(groupName) ?? []);
    });

    return [
      {
        name: fileHeadingName,
        message: filePath,
        role: 'heading',
      },
      ...groupedChoices,
    ];
  }

  private buildGroupedChoices(
    fileHeadingName: string,
    filePath: string,
    groupName: string,
    tests: CatalogTest[]
  ): PromptChoice[] {
    const groupHeadingName = `heading:group:${filePath}:${groupName}`;

    return [
      {
        name: groupHeadingName,
        message: `  ${groupName}`,
        role: 'heading',
      },
      ...tests
        .sort((left, right) => left.testName.localeCompare(right.testName))
        .map((testCase) => this.buildTestChoice(testCase, [fileHeadingName, groupHeadingName])),
    ];
  }

  private buildUngroupedChoices(fileHeadingName: string, _filePath: string, tests: CatalogTest[]): PromptChoice[] {
    return tests
      .sort((left, right) => left.testName.localeCompare(right.testName))
      .map((testCase) => this.buildTestChoice(testCase, [fileHeadingName]));
  }

  private buildTestChoice(testCase: CatalogTest, parentHeadingNames: string[]): PromptChoice {
    return {
      name: testCase.id,
      message: `    ${testCase.testName}`,
      searchText: `${testCase.filePath} ${testCase.groupName ?? ''} ${testCase.testName}`,
      parentHeadingNames,
    };
  }

  private filterChoices(input: string, choices: PromptChoice[]): PromptChoice[] {
    const normalizedTerms = this.normalizeInput(input).split(' ').filter(Boolean);

    if (normalizedTerms.length === 0) {
      return choices;
    }

    const matchedTests = choices.filter((choice) => {
      if (choice.role === 'heading') {
        return false;
      }

      const normalizedMessage = this.normalizeInput(choice.searchText ?? choice.message);

      return normalizedTerms.every((term) => normalizedMessage.includes(term));
    });

    const headingNames = new Set(matchedTests.flatMap((choice) => choice.parentHeadingNames ?? []));

    return choices.filter((choice) => {
      if (choice.role === 'heading') {
        return headingNames.has(choice.name);
      }

      return matchedTests.includes(choice);
    });
  }

  private normalizeInput(value: string): string {
    return value.trim().toLowerCase();
  }

  private groupTestsByFile(tests: CatalogTest[]): Map<string, CatalogTest[]> {
    return tests.reduce((testsByFile, testCase) => {
      const fileTests = testsByFile.get(testCase.filePath) ?? [];

      fileTests.push(testCase);
      testsByFile.set(testCase.filePath, fileTests);

      return testsByFile;
    }, new Map<string, CatalogTest[]>());
  }

  private groupTestsByGroup(tests: CatalogTest[]): Map<string | null, CatalogTest[]> {
    return tests.reduce((testsByGroup, testCase) => {
      const groupTests = testsByGroup.get(testCase.groupName) ?? [];

      groupTests.push(testCase);
      testsByGroup.set(testCase.groupName, groupTests);

      return testsByGroup;
    }, new Map<string | null, CatalogTest[]>());
  }

  private compareGroupNames(left: string | null, right: string | null): number {
    if (left === null && right === null) {
      return 0;
    }

    if (left === null) {
      return 1;
    }

    if (right === null) {
      return -1;
    }

    return left.localeCompare(right);
  }
}
