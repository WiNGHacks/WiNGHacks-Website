module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.js'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { presets: [['@babel/preset-env', { targets: { node: 'current' } }], ['@babel/preset-react', { runtime: 'automatic' }]] }] },
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': '<rootDir>/scripts/test-style-stub.cjs',
    '\\.(png|jpe?g|gif|webp|svg|mp4|woff2?|ttf)$': '<rootDir>/scripts/test-file-stub.cjs',
  },
};
