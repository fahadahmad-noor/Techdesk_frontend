#!/usr/bin/env node
// Guards against the recurring bug class found repeatedly this session: a frontend TS union
// type silently drifting out of sync with the backend enum/CHECK-constraint it's supposed to
// mirror (previously found in AssetStatus, GadgetType, and TenantStatus). There is no shared
// API contract (no OpenAPI codegen) between frontend and backend in this project, so this
// script is a lightweight, dependency-free stand-in: it extracts the literal union values from
// known frontend type declarations via regex and diffs them against the backend's real values
// (hardcoded here, with a citation for where to re-verify them). Run as part of `npm run build`
// so drift fails the build immediately instead of shipping silently.
//
// To add a new guarded enum: add an entry to CONTRACTS below.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const FRONTEND_ROOT = join(__dirname, '..')

const CONTRACTS = [
  {
    name: 'AssetStatus',
    frontendFile: 'src/types/asset.ts',
    // Source of truth: db/migration/tenant/V6__create_assets_table.sql (CHECK constraint)
    // plus asset-service's UpdateAssetRequest.java status @Pattern regex. ASSIGNED is set only
    // via assign()/return(), never via the status regex, but is a real reachable value.
    backendValues: ['AVAILABLE', 'ASSIGNED', 'UNDER_REPAIR', 'IN_PROCUREMENT', 'LOST', 'DAMAGED', 'RETIRED'],
  },
  {
    name: 'GadgetType',
    frontendFile: 'src/types/gadget.ts',
    // Source of truth: db/migration/tenant/V21__create_gadget_type_approval_rules.sql seed rows
    // (also mirrored in gadget-service's GadgetRequestService.GADGET_TO_ASSET_CATEGORY + OTHER).
    backendValues: ['LAPTOP', 'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADPHONES', 'PRINTER', 'ROUTER', 'OTHER'],
  },
  {
    name: 'TenantStatus',
    frontendFile: 'src/types/tenant.ts',
    // Source of truth: tenant-service's entity/TenantStatus.java enum.
    backendValues: ['PENDING', 'ACTIVE', 'SUSPENDED'],
  },
]

// Extracts the quoted string-literal union values from `export type Name = 'A' | 'B' | ...`
// May span multiple lines, so this is intentionally not anchored to a single line.
function extractUnionValues(fileContent, typeName) {
  const declPattern = new RegExp(`export type ${typeName}\\s*=([^\\n]*(?:\\n(?!export)[^\\n]*)*)`)
  const match = fileContent.match(declPattern)
  if (!match) {
    throw new Error(`Could not find "export type ${typeName} = ..." declaration`)
  }
  const literals = [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
  if (literals.length === 0) {
    throw new Error(`Found "export type ${typeName}" but extracted zero string literals`)
  }
  return literals
}

function setsEqual(a, b) {
  const sa = new Set(a)
  const sb = new Set(b)
  return sa.size === sb.size && [...sa].every((v) => sb.has(v))
}

let failed = false

for (const { name, frontendFile, backendValues } of CONTRACTS) {
  const path = join(FRONTEND_ROOT, frontendFile)
  let frontendValues
  try {
    const content = readFileSync(path, 'utf-8')
    frontendValues = extractUnionValues(content, name)
  } catch (err) {
    console.error(`[enum-contract] ${name}: FAILED to read/parse ${frontendFile} — ${err.message}`)
    failed = true
    continue
  }

  if (!setsEqual(frontendValues, backendValues)) {
    const missing = backendValues.filter((v) => !frontendValues.includes(v))
    const extra = frontendValues.filter((v) => !backendValues.includes(v))
    console.error(`[enum-contract] ${name}: MISMATCH between ${frontendFile} and backend truth`)
    if (missing.length) console.error(`  missing from frontend: ${missing.join(', ')}`)
    if (extra.length) console.error(`  frontend has values backend doesn't: ${extra.join(', ')}`)
    console.error(`  frontend: [${frontendValues.join(', ')}]`)
    console.error(`  backend:  [${backendValues.join(', ')}]`)
    failed = true
  } else {
    console.log(`[enum-contract] ${name}: OK (${frontendValues.length} values match)`)
  }
}

if (failed) {
  console.error('\n[enum-contract] One or more contracts are out of sync. Fix the frontend type ' +
    '(or, if the backend genuinely changed, update backendValues in scripts/check-enum-contracts.mjs ' +
    'and cite the new source).')
  process.exit(1)
}
