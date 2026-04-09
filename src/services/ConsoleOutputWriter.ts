import type { OutputWriter } from '@/contracts/OutputWriter';

export class ConsoleOutputWriter implements OutputWriter {
  public writeLine(message: string): void {
    console.log(message);
  }
}
