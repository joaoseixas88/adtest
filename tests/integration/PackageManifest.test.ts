import packageJson from '../../package.json';

describe('package manifest', () => {
  it('declares runtime dependencies required by the distributed CLI', () => {
    expect(packageJson.dependencies).toEqual(
      expect.objectContaining({
        typescript: expect.any(String),
      })
    );
  });
});
