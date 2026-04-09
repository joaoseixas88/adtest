export interface ExternalProcessCommand {
  executable: string;
  args: string[];
  stdin?: string;
}
