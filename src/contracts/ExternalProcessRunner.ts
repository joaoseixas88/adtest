import type { ExternalProcessCommand } from '@/models/ExternalProcessCommand';
import type { ExternalProcessResult } from '@/models/ExternalProcessResult';

export interface ExternalProcessRunner {
  run(command: ExternalProcessCommand): Promise<ExternalProcessResult>;
}
