import nextJest from 'next/jest.js';

const createJestConfig = nextJest({ dir: './' });

/** ESM-only packages (next-intl and its dependencies) that must be transpiled for Jest */
const ESM_PACKAGES = ['next-intl', 'use-intl', 'intl-messageformat', '@formatjs', '@schummar', '@eloqnt'];

/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'node',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
  testMatch: ['<rootDir>/__tests__/**/*.test.ts'],
};

export default async function jestConfig() {
  const nextConfig = await createJestConfig(config)();
  return {
    ...nextConfig,
    transformIgnorePatterns: nextConfig.transformIgnorePatterns.map((pattern) =>
      pattern.replace('(?!(geist|', `(?!(${ESM_PACKAGES.join('|')}|geist|`),
    ),
  };
}
