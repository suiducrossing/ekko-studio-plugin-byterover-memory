import { readFileSync } from 'node:fs'
import { assertContracts } from './sdk/harness/contracts.mjs'
import { createAdapter } from './lib/adapter.mjs'

export const contract = assertContracts(
  JSON.parse(readFileSync(new URL('./contracts/plugin.json', import.meta.url), 'utf8')),
)

export function createRuntime(ctx, deps = {}) {
  const adapter = createAdapter(ctx, { ...deps, contract })
  adapter.init()
  return adapter
}

/** @param {import('@ekko-studio/plugin-sdk').PluginContext} ctx */
export function apply(ctx) {
  const adapter = createRuntime(ctx)
  return () => adapter.dispose()
}
