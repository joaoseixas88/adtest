#!/usr/bin/env node

import { createCliApplication } from '@/factories/createCliApplication';
import { CliOptionsParser } from '@/services/CliOptionsParser';

export async function main(): Promise<void> {
  try {
    const optionsParser = new CliOptionsParser();
    const options = optionsParser.parse(process.argv.slice(2));
    const application = createCliApplication(options);
    const exitCode = await application.run(process.cwd());

    process.exitCode = exitCode;
  } catch (error) {
    console.error('Ocorreu um erro ao executar a CLI.');

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  }
}

void main();
