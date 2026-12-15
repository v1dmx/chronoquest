import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('Regression: BUG-04 (tsc must not scan coverage/)', () => {
  it('excludes the coverage directory from tsconfig', () => {
    const config = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
    expect(config.exclude).toContain('coverage');
  });
});
