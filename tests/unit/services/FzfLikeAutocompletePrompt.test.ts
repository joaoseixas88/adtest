import { FzfLikeAutocompletePrompt } from '@/services/FzfLikeAutocompletePrompt';

function createPrompt(): FzfLikeAutocompletePrompt {
  return new FzfLikeAutocompletePrompt({
    name: 'selection',
    type: 'autocomplete',
    message: 'Select',
    multiple: true,
    choices: [{ name: 'first' }, { name: 'second' }],
    stdout: {
      write: jest.fn(),
      columns: 120,
    },
    stdin: {},
  });
}

describe('FzfLikeAutocompletePrompt', () => {
  it('moves down when alt+j is pressed', async () => {
    const prompt = createPrompt();
    const downSpy = jest.spyOn(prompt as any, 'down').mockResolvedValue(undefined);

    await prompt.keypress('\u001bj', { meta: true, name: 'j' });

    expect(downSpy).toHaveBeenCalledTimes(1);
  });

  it('moves up when alt+k is pressed', async () => {
    const prompt = createPrompt();
    const upSpy = jest.spyOn(prompt as any, 'up').mockResolvedValue(undefined);

    await prompt.keypress('\u001bk', { meta: true, name: 'k' });

    expect(upSpy).toHaveBeenCalledTimes(1);
  });

  it('toggles the focused item when tab is pressed', async () => {
    const prompt = createPrompt();
    const spaceSpy = jest.spyOn(prompt as any, 'space').mockResolvedValue(undefined);

    await prompt.keypress('\t', { name: 'tab' });

    expect(spaceSpy).toHaveBeenCalledTimes(1);
  });

  it('selects the focused item before submitting when nothing is marked', () => {
    const prompt = createPrompt();
    const focusedChoice = { name: 'first', enabled: false };
    const toggleSpy = jest.spyOn(prompt as any, 'toggle').mockReturnValue(focusedChoice);
    const submitSpy = jest
      .spyOn(Object.getPrototypeOf(FzfLikeAutocompletePrompt.prototype), 'submit')
      .mockReturnValue(undefined);

    Object.defineProperty(prompt, 'selected', {
      configurable: true,
      get: () => [],
    });
    Object.defineProperty(prompt, 'focused', {
      configurable: true,
      get: () => focusedChoice,
    });

    prompt.submit();

    expect(toggleSpy).toHaveBeenCalledWith(focusedChoice, true);
    expect(submitSpy).toHaveBeenCalledTimes(1);

    submitSpy.mockRestore();
  });

  it('submits directly when there are already selected items', () => {
    const prompt = createPrompt();
    const toggleSpy = jest.spyOn(prompt as any, 'toggle').mockReturnValue(undefined);
    const submitSpy = jest
      .spyOn(Object.getPrototypeOf(FzfLikeAutocompletePrompt.prototype), 'submit')
      .mockReturnValue(undefined);

    Object.defineProperty(prompt, 'selected', {
      configurable: true,
      get: () => [{ name: 'first', enabled: true }],
    });

    prompt.submit();

    expect(toggleSpy).not.toHaveBeenCalled();
    expect(submitSpy).toHaveBeenCalledTimes(1);

    submitSpy.mockRestore();
  });
});
