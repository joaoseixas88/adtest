import type { CatalogFile } from '@/models/CatalogFile';
import type { CatalogTest } from '@/models/CatalogTest';

export interface TestCatalog {
  files: CatalogFile[];
  tests: CatalogTest[];
}
