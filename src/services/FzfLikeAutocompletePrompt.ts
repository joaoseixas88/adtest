const AutoCompletePrompt = require('enquirer/lib/prompts/autocomplete');

interface PromptKeyEvent {
  meta?: boolean;
  option?: boolean;
  name?: string;
}

export class FzfLikeAutocompletePrompt extends AutoCompletePrompt {
  public constructor(options: object) {
    super(options);
  }

  public async keypress(input: string, event: PromptKeyEvent = {}): Promise<unknown> {
    if (this.isAltNavigation(event, 'j')) {
      return this.down();
    }

    if (this.isAltNavigation(event, 'k')) {
      return this.up();
    }

    if (event.name === 'tab') {
      return this.space();
    }

    return super.keypress(input, event);
  }

  public submit(): unknown {
    if (this.options.multiple === true && this.selected.length === 0) {
      if (!this.focused) {
        return this.alert();
      }

      this.toggle(this.focused, true);
    }

    return super.submit();
  }

  private isAltNavigation(event: PromptKeyEvent, keyName: string): boolean {
    return (event.meta === true || event.option === true) && event.name === keyName;
  }
}
