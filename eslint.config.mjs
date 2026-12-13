import { defineConfig } from 'eslint/config'
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'

// Flat config for the ESLint CLI, which replaces `next lint` from Next 16.
// eslint-config-next already ignores .next, out, build and next-env.d.ts.
export default defineConfig([
  ...nextCoreWebVitals,
  { ignores: ['test-results/**', 'playwright-report/**'] },
])
