export type SelectionEngine = 'enquirer' | 'fzf';

export interface CliOptions {
  engine: SelectionEngine;
  textOutputOnly: boolean;
  copyToClipboard: boolean;
  loadLast: boolean;
  historyOnly: boolean;
}
