import { CliOptionsParser } from '@/services/CliOptionsParser';

describe('CliOptionsParser', () => {
  it('uses fzf by default', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse([])).toEqual({
      engine: 'fzf',
      textOutputOnly: false,
      copyToClipboard: false,
      loadLast: false,
      historyOnly: false,
    });
  });

  it('parses fzf engine from short flag', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['-e', 'fzf'])).toEqual({
      engine: 'fzf',
      textOutputOnly: false,
      copyToClipboard: false,
      loadLast: false,
      historyOnly: false,
    });
  });

  it('parses enquirer engine from long flag', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['--engine', 'enquirer'])).toEqual({
      engine: 'enquirer',
      textOutputOnly: false,
      copyToClipboard: false,
      loadLast: false,
      historyOnly: false,
    });
  });

  it('parses text output mode', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['-t'])).toEqual({
      engine: 'fzf',
      textOutputOnly: true,
      copyToClipboard: false,
      loadLast: false,
      historyOnly: false,
    });
  });

  it('parses clipboard mode', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['-c'])).toEqual({
      engine: 'fzf',
      textOutputOnly: false,
      copyToClipboard: true,
      loadLast: false,
      historyOnly: false,
    });
  });

  it('parses load last mode', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['-l', 'last'])).toEqual({
      engine: 'fzf',
      textOutputOnly: false,
      copyToClipboard: false,
      loadLast: true,
      historyOnly: false,
    });
  });

  it('parses bare -l as load last mode', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['-l'])).toEqual({
      engine: 'fzf',
      textOutputOnly: false,
      copyToClipboard: false,
      loadLast: true,
      historyOnly: false,
    });
  });

  it('parses bare --load as load last mode', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['--load'])).toEqual({
      engine: 'fzf',
      textOutputOnly: false,
      copyToClipboard: false,
      loadLast: true,
      historyOnly: false,
    });
  });

  it('parses positional last as load last mode', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['last'])).toEqual({
      engine: 'fzf',
      textOutputOnly: false,
      copyToClipboard: false,
      loadLast: true,
      historyOnly: false,
    });
  });

  it('parses history mode', () => {
    const parser = new CliOptionsParser();

    expect(parser.parse(['-h'])).toEqual({
      engine: 'fzf',
      textOutputOnly: false,
      copyToClipboard: false,
      loadLast: false,
      historyOnly: true,
    });
  });

  it('rejects using -l and -h together', () => {
    const parser = new CliOptionsParser();

    expect(() => parser.parse(['-l', 'last', '-h'])).toThrow('Use apenas um entre `-l last` e `-h`.');
  });

  it('rejects invalid load values', () => {
    const parser = new CliOptionsParser();

    expect(() => parser.parse(['-l', 'older'])).toThrow('Valor inválido para `-l/--load`. Use `last`.');
  });

  it('rejects unsupported engines', () => {
    const parser = new CliOptionsParser();

    expect(() => parser.parse(['-e', 'invalid'])).toThrow('Motor de seleção inválido. Use `fzf` ou `enquirer`.');
  });
});
