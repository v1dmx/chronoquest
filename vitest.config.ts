import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: './coverage',
      include: [
        'server/config.ts',
        'server/auth.ts',
        'server/contentStore.ts',
        'server/validation.ts',
        'server/services/**/*.ts',
        'server/db.ts',
        'server/app.ts',
        'src/utils/progression.ts',
      ],
      thresholds: {
        lines: 60,
        functions: 60,
        statements: 60,
      },
    },
  },
});
