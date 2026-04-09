import type { CatalogFile } from '@/models/CatalogFile';
import type { CatalogTest } from '@/models/CatalogTest';

export interface TestSelectionPrompt {
  selectFilePaths(files: CatalogFile[]): Promise<string[]>;
  selectTestIds(tests: CatalogTest[]): Promise<string[]>;
}
