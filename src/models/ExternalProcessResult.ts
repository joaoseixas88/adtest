export interface ExternalProcessResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  failedToSpawn: boolean;
}
