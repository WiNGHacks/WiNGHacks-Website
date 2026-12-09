import { test } from 'node:test';
import assert from 'node:assert/strict';
import config from '../vite.config.mjs';

test('production build preserves Render public env names without exposing secrets', () => {
  const original = { ...process.env };
  try {
    process.env.REACT_APP_API_BASE_URL = 'https://backend.example.test';
    process.env.REACT_APP_CLERK_PUBLISHABLE_KEY = 'pk_live_build_test';
    process.env.REACT_APP_PORTAL_ADMIN_ONLY = 'false';
    process.env.CLERK_SECRET_KEY = 'never-bundle-this-secret';
    const result = config({ mode: 'production' });
    assert.equal(result.build.outDir, 'build');
    assert.equal(result.define['process.env.REACT_APP_API_BASE_URL'], '"https://backend.example.test"');
    assert.equal(result.define['process.env.REACT_APP_PORTAL_ADMIN_ONLY'], '"false"');
    assert.equal(result.define['process.env.REACT_APP_CLERK_PUBLISHABLE_KEY'], '"pk_live_build_test"');
    assert.equal(Object.keys(result.define).length, 4);
    assert.ok(!JSON.stringify(result.define).includes('never-bundle-this-secret'));
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in original)) delete process.env[key];
    Object.assign(process.env, original);
  }
});
