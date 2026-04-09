import type { CatalogTest } from '@/models/CatalogTest';
import type { ExternalSelectionEntry } from '@/models/ExternalSelectionEntry';

export class ExternalSelectionEntryBuilder {
  public build(tests: CatalogTest[]): ExternalSelectionEntry[] {
    return [...tests]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((testCase) => ({
        id: testCase.id,
        display: this.buildDisplayText(testCase),
      }));
  }

  private buildDisplayText(testCase: CatalogTest): string {
    const groupText = testCase.groupName ? `  ${testCase.groupName}` : '  Sem grupo';
    const testText = `      ${testCase.testName}`;

    return `${groupText}${testText}`;
  }
}
