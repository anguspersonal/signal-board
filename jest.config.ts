import type { Config } from 'jest'

/**
 * Jest Configuration
 * 
 * This configures Jest to work with:
 * - TypeScript (.ts/.tsx files) via ts-jest preset
 * - React components via jsdom environment
 * - Custom path aliases (@/components/*) for imports
 * - CSS/SCSS file mocking (identity-obj-proxy)
 * - Separate TypeScript config for testing (tsconfig.jest.json)
 * 
 * Why separate tsconfig.jest.json? Because Next.js uses "jsx": "preserve"
 * but Jest needs "jsx": "react-jsx" to transform JSX syntax.
 */
const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testPathIgnorePatterns: ['<rootDir>/.next/', '<rootDir>/node_modules/', '<rootDir>/tests/'],
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: 'tsconfig.jest.json'
    }]
  }
}

export default config
