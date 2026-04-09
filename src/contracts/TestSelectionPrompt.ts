import type { CatalogTest } from '@/models/CatalogTest';

export interface TestSelectionPrompt {
  selectTestIds(tests: CatalogTest[]): Promise<string[]>;
}
