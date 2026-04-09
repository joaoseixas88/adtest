import type { CatalogFile } from '@/models/CatalogFile';
import type { CatalogTest } from '@/models/CatalogTest';
import type { ParsedTestFile } from '@/models/ParsedTestFile';
import type { TestCatalog } from '@/models/TestCatalog';

export class TestCatalogBuilder {
  public build(parsedFiles: ParsedTestFile[]): TestCatalog {
    const sortedParsedFiles = [...parsedFiles].sort((left, right) => {
      if (left.suite !== right.suite) {
        return left.suite.localeCompare(right.suite);
      }

      return left.filePath.localeCompare(right.filePath);
    });

    const tests = sortedParsedFiles.flatMap((parsedFile) => this.buildTestsForFile(parsedFile));
    const testCountByFile = this.createTestCountByFile(tests);
    const files = sortedParsedFiles
      .filter((parsedFile) => testCountByFile.has(parsedFile.filePath))
      .map((parsedFile) => this.buildCatalogFile(parsedFile, testCountByFile.get(parsedFile.filePath) ?? 0));

    return { files, tests };
  }

  private buildTestsForFile(parsedFile: ParsedTestFile): CatalogTest[] {
    const groupedTests = parsedFile.groups.flatMap((group) =>
      group.tests.map((testCase) => this.buildCatalogTest(parsedFile.filePath, parsedFile.suite, group.name, testCase.name))
    );
    const ungroupedTests = parsedFile.ungroupedTests.map((testCase) =>
      this.buildCatalogTest(parsedFile.filePath, parsedFile.suite, null, testCase.name)
    );

    return [...groupedTests, ...ungroupedTests];
  }

  private buildCatalogFile(parsedFile: ParsedTestFile, testCount: number): CatalogFile {
    return {
      filePath: parsedFile.filePath,
      suite: parsedFile.suite,
      testCount,
      label: `${parsedFile.suite} / ${parsedFile.filePath}`,
    };
  }

  private buildCatalogTest(
    filePath: string,
    suite: string,
    groupName: string | null,
    testName: string
  ): CatalogTest {
    const groupSegment = groupName ?? '';

    return {
      id: `${filePath}::${groupSegment}::${testName}`,
      filePath,
      suite,
      groupName,
      testName,
      label: `${suite} / ${groupName ?? 'Sem grupo'} / ${testName}`,
    };
  }

  private createTestCountByFile(tests: CatalogTest[]): Map<string, number> {
    return tests.reduce((testCountByFile, testCase) => {
      testCountByFile.set(testCase.filePath, (testCountByFile.get(testCase.filePath) ?? 0) + 1);

      return testCountByFile;
    }, new Map<string, number>());
  }
}
