// jest.config.ts
import type { Config } from 'jest'

const config: Config = {
  // Use ts-jest to transpile TypeScript
  preset: 'ts-jest',
  testEnvironment: 'node',

  // Only run unit tests here; E2E is handled by Playwright
  testMatch: ['<rootDir>/tests/unit/**/*.test.ts'],

  // Module path aliases matching tsconfig.json
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },

  // Transform TypeScript and resolve JSON imports
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        // Relax some checks for test files
        strict: false,
        esModuleInterop: true,
        resolveJsonModule: true,
        module: 'commonjs',
      },
    }],
  },

  // Coverage configuration
  collectCoverageFrom: [
    'src/lib/**/*.ts',
    '!src/lib/db.ts',         // skip DB singleton (requires live DB)
  ],
  coverageThreshold: {
    global: {
      branches:  60,
      functions: 70,
      lines:     70,
      statements: 70,
    },
  },

  // Ignore Next.js build output and node_modules
  testPathIgnorePatterns: ['/node_modules/', '/.next/'],

  // Clear mocks between tests
  clearMocks: true,
  restoreMocks: true,
}

export default config
