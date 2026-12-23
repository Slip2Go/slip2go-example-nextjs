import { run } from '../../src/handler.mjs'

export const runtime = 'nodejs'

export async function POST(request) {
  return run(request)
}
