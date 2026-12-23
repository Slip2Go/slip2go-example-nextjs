import { configuration } from '../../src/handler.mjs'

export const dynamic = 'force-dynamic'

export function GET(request) {
  return configuration(request)
}
