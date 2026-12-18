// Interop with pkc-http-router (https://github.com/pkcprotocol/pkc-http-router), a router that verifies provider
// records, at the commit scripts/setup-pkc-http-router.sh checks out, run with its default settings (signature
// verification on, unroutable addresses dropped). Not part of `npm test`: run it with `npm run test:pkc-http-router`,
// on Node 24. The client runs as a service of a real libp2p node, which passes it the node's key and addresses.

import { spawn } from 'node:child_process'
import * as fs from 'node:fs'
import * as net from 'node:net'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateKeyPair } from '@libp2p/crypto/keys'
import { peerIdFromPrivateKey } from '@libp2p/peer-id'
import { expect } from 'aegir/chai'
import { createLibp2p } from 'libp2p'
import { CID } from 'multiformats/cid'
import * as raw from 'multiformats/codecs/raw'
import { sha256 } from 'multiformats/hashes/sha2'
import { delegatedRoutingV1HttpApiClientContentRouting } from '../src/index.ts'
import { PROVIDE_ADVISORY_TTL_MS, signedProvidersBody } from '../src/provider-record.ts'
import type { PrivateKey } from '@libp2p/interface'
import type { Libp2p } from 'libp2p'
import type { ChildProcess } from 'node:child_process'

const routerDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.tmp/pkc-http-router')

// What a node with an AutoTLS certificate announces. Loopback and private addresses would be dropped by the
// router's default settings.
const ANNOUNCED = '/dns4/abc.libp2p.direct/tcp/4003/tls/ws'

interface ProvidersResponse {
  Providers: Array<{ Schema: string, ID: string, Addrs: string[], Protocols?: Array<string | null> }>
}

async function freePort (): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()

      if (address == null || typeof address === 'string') {
        reject(new Error('no port'))
        return
      }

      server.close(() => { resolve(address.port) })
    })
  })
}

async function makeCids (count: number, label: string): Promise<CID[]> {
  return Promise.all(Array.from({ length: count }, async (_, i) => CID.createV1(raw.code, await sha256.digest(new TextEncoder().encode(`${label} ${i}`)))))
}

describe('pkc-http-router accepts and serves what provide() announces', () => {
  let router: ChildProcess | undefined
  let routerUrl: string
  let dataDir: string | undefined

  async function getProviders (cid: CID): Promise<ProvidersResponse | undefined> {
    const res = await fetch(`${routerUrl}/routing/v1/providers/${cid}`, { headers: { accept: 'application/json' } })

    if (res.status === 404) {
      // the router's answer for a CID with no providers
      return undefined
    }

    if (res.status !== 200) {
      throw new Error(`provider lookup failed with status ${res.status}: ${await res.text()}`)
    }

    return res.json()
  }

  async function createNode (privateKey: PrivateKey, announce: string[]): Promise<Libp2p<{ routing: ReturnType<ReturnType<typeof delegatedRoutingV1HttpApiClientContentRouting>> }>> {
    return createLibp2p({
      privateKey,
      addresses: { announce },
      services: {
        routing: delegatedRoutingV1HttpApiClientContentRouting({ url: routerUrl, cacheTTL: 0 })
      }
    })
  }

  async function putBody (body: string): Promise<number> {
    const res = await fetch(`${routerUrl}/routing/v1/providers/`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body })
    await res.text()
    return res.status
  }

  before(async () => {
    if (!fs.existsSync(path.join(routerDir, 'dist/bin/www.js'))) {
      throw new Error(`pkc-http-router is not built in ${routerDir}: run scripts/setup-pkc-http-router.sh`)
    }

    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'delegated-routing-pkc-http-router-'))
    const port = await freePort()
    routerUrl = `http://127.0.0.1:${port}`
    // cwd is where it keeps data/database.sqlite
    router = spawn(process.execPath, [path.join(routerDir, 'dist/bin/www.js')], {
      cwd: dataDir,
      env: { ...process.env, PORT: String(port) },
      stdio: ['ignore', 'ignore', 'inherit']
    })

    for (let attempt = 0; attempt < 100; attempt++) {
      if (await fetch(`${routerUrl}/routing/v1/providers/bafkqaaa`).then(() => true, () => false)) {
        break
      }

      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  })

  after(async () => {
    router?.kill()

    if (dataDir != null) {
      fs.rmSync(dataDir, { recursive: true, force: true })
    }
  })

  it('stores 250 cids provided through libp2p, 100 per request, and serves the node as their provider', async () => {
    const privateKey = await generateKeyPair('Ed25519')
    const node = await createNode(privateKey, [ANNOUNCED])

    try {
      const cids = await makeCids(250, 'interop')
      await Promise.all(cids.map(async (cid) => node.contentRouting.provide(cid)))

      for (const cid of [cids[0], cids[149], cids[249]]) {
        const providers = (await getProviders(cid))?.Providers ?? []
        expect(providers.map((p) => p.ID)).to.deep.equal([node.peerId.toString()])
        expect(providers[0]?.Addrs).to.deep.equal([ANNOUNCED])
        expect(providers[0]?.Protocols).to.deep.equal(['transport-bitswap'])
      }
    } finally {
      await node.stop()
    }
  })

  it('refuses a record whose payload changed after it was signed', async () => {
    const privateKey = await generateKeyPair('Ed25519')
    const [cid] = await makeCids(1, 'tampered')
    const body = await signedProvidersBody({ peerId: peerIdFromPrivateKey(privateKey).toString(), addrs: [ANNOUNCED], keys: [cid.toString()], timestampMs: Date.now(), advisoryTtlMs: PROVIDE_ADVISORY_TTL_MS }, privateKey)

    expect(await putBody(body.replace('abc.libp2p.direct', 'xyz.libp2p.direct'))).to.equal(403)
    expect(await getProviders(cid)).to.be.undefined()
  })

  it('refuses a record signed by another key than its peer id', async () => {
    const privateKey = await generateKeyPair('Ed25519')
    const [cid] = await makeCids(1, 'wrong key')
    const body = await signedProvidersBody({ peerId: peerIdFromPrivateKey(privateKey).toString(), addrs: [ANNOUNCED], keys: [cid.toString()], timestampMs: Date.now(), advisoryTtlMs: PROVIDE_ADVISORY_TTL_MS }, await generateKeyPair('Ed25519'))

    expect(await putBody(body)).to.equal(403)
  })

  it('refuses a record more than a day old', async () => {
    const privateKey = await generateKeyPair('Ed25519')
    const [cid] = await makeCids(1, 'stale')
    const body = await signedProvidersBody({ peerId: peerIdFromPrivateKey(privateKey).toString(), addrs: [ANNOUNCED], keys: [cid.toString()], timestampMs: Date.now() - 25 * 60 * 60 * 1000, advisoryTtlMs: PROVIDE_ADVISORY_TTL_MS }, privateKey)

    expect(await putBody(body)).to.equal(403)
  })

  it('drops loopback addresses with its default settings, so a node announcing only those is not stored', async () => {
    const node = await createNode(await generateKeyPair('Ed25519'), ['/ip4/127.0.0.1/tcp/4002'])

    try {
      const [cid] = await makeCids(1, 'loopback')
      await node.contentRouting.provide(cid)
      expect(await getProviders(cid)).to.be.undefined()
    } finally {
      await node.stop()
    }
  })
})
