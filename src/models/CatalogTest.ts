export interface CatalogTest {
  id: string;
  filePath: string;
  suite: string;
  groupName: string | null;
  testName: string;
  label: string;
}
