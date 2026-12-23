import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'stay-b1z',
    compatibilityDate: '2026-12-23',
    entrypoint: './worker/index.ts',
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
    domains: ['stay.b1z.app'],
    env: {
      STAY_KV: bindings.kv(),
    },
  },
})
