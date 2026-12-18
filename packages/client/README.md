> [!NOTE]
> **This is the pkcprotocol build of the Delegated Routing V1 HTTP API client**, published as [`@pkcprotocol/delegated-routing-v1-http-api-client`](https://www.npmjs.com/package/@pkcprotocol/delegated-routing-v1-http-api-client). Only `packages/client` is published from this fork.
>
> Why it exists: [pkc-js](https://github.com/pkcprotocol/pkc-js) hosts communities on a Helia node, and that node has to announce the blocks it serves to delegated HTTP routers, the way Kubo does. Upstream's content router finds providers but its `provide()` does nothing, so a Helia node cannot announce itself ([pkc-js#708](https://github.com/pkcprotocol/pkc-js/issues/708)).
>
> Branches: `pkc` (default) is an upstream release tag plus the patches below. `main` follows upstream untouched.
>
> Rules: every patch is also proposed upstream, and is dropped here once an upstream release has it. Versions are `<upstream>-pkc.<n>`, and a new one is published to npm on every push to `pkc` that changes more than Markdown.
>
> | Patch | Upstream |
> |---|---|
> | Implement `provide()`: signed provider records, 100 per request | [#211](https://github.com/ipfs/helia-delegated-routing-v1-http-api/pull/211), opt-in there |
>
> Bugs in this build: [pkcprotocol/helia-delegated-routing-v1-http-api issues](https://github.com/pkcprotocol/helia-delegated-routing-v1-http-api/issues).

<p align="center">
  <a href="https://github.com/ipfs/helia" title="Helia">
    <img src="https://raw.githubusercontent.com/ipfs/helia/main/assets/helia.png" alt="Helia logo" width="300" />
  </a>
</p>

# @pkcprotocol/delegated-routing-v1-http-api-client

[![ipfs.tech](https://img.shields.io/badge/project-IPFS-blue.svg?style=flat-square)](https://ipfs.tech)
[![Discuss](https://img.shields.io/discourse/https/discuss.ipfs.tech/posts.svg?style=flat-square)](https://discuss.ipfs.tech)
[![codecov](https://img.shields.io/codecov/c/github/ipfs/helia-delegated-routing-v1-http-api.svg?style=flat-square)](https://codecov.io/gh/ipfs/helia-delegated-routing-v1-http-api)
[![CI](https://img.shields.io/github/actions/workflow/status/ipfs/helia-delegated-routing-v1-http-api/js-test-and-release.yml?branch=main\&style=flat-square)](https://github.com/ipfs/helia-delegated-routing-v1-http-api/actions/workflows/js-test-and-release.yml?query=branch%3Amain)

> A Delegated Routing V1 HTTP API client

# About

<!--

!IMPORTANT!

Everything in this README between "# About" and "# Install" is automatically
generated and will be overwritten the next time the doc generator is run.

To make changes to this section, please update the @packageDocumentation section
of src/index.js or src/index.ts

To experiment with formatting, please run "npm run docs" from the root of this
repo and examine the changes made.

-->

A client implementation of the IPFS [Delegated Routing V1 HTTP API](https://specs.ipfs.tech/routing/http-routing-v1/) that can be used to interact with any compliant server implementation.

## Example

```typescript
import { delegatedRoutingV1HttpApiClient } from '@pkcprotocol/delegated-routing-v1-http-api-client'
import { CID } from 'multiformats/cid'
import { defaultLogger } from '@libp2p/logger'

const client = delegatedRoutingV1HttpApiClient({
  url: 'https://example.org'
})({
  logger: defaultLogger()
})

for await (const prov of client.getProviders(CID.parse('QmFoo'))) {
  // ...
}
```

### How to use with libp2p

The client can be configured as a libp2p service, this will enable it as both a ContentRouting and a PeerRouting implementation

## Example

```typescript
import { delegatedRoutingV1HttpApiClient } from '@pkcprotocol/delegated-routing-v1-http-api-client'
import { createLibp2p } from 'libp2p'
import { peerIdFromString } from '@libp2p/peer-id'

const libp2p = await createLibp2p({
  // other config here
  services: {
    delegatedRouting: delegatedRoutingV1HttpApiClient({
      url: 'https://example.org'
    })
  }
})

// later this will use the configured HTTP gateway
await libp2p.peerRouting.findPeer(peerIdFromString('QmFoo'))
```

### Providing

When the client runs as a libp2p service, `contentRouting.provide(cid)`
announces the node to the router as a provider of the CID, with the signed
records Kubo sends: `PUT /routing/v1/providers/`, schema `bitswap`, protocol
`transport-bitswap`, AdvisoryTTL 24h, signed with the node's private key. The
records carry the node's public addresses, or when it has none its interface
addresses with the IP unspecified, for the router to fill in. CIDs provided in
the same tick share requests of up to 100 CIDs each.

Nothing is announced unless `provide` is called, and nothing is announced
again by itself: routers keep a record for a limited time (often 24 hours), so
call `provide` again before then for content that is still served.

## Example

```typescript
import { delegatedRoutingV1HttpApiClientContentRouting } from '@pkcprotocol/delegated-routing-v1-http-api-client'
import { createLibp2p } from 'libp2p'
import { CID } from 'multiformats/cid'

const libp2p = await createLibp2p({
  // other config here
  services: {
    delegatedRouting: delegatedRoutingV1HttpApiClientContentRouting({
      url: 'https://example.org'
    })
  }
})

await libp2p.contentRouting.provide(CID.parse('QmFoo'))
```

### Caching

By default, the client caches successful (200) delegated routing responses in browser environments (that support the [Cache API](https://developer.mozilla.org/en-US/docs/Web/API/Cache)) for a duration of 5 minutes. The client does this by adding an `x-cache-expires` header to the response object.

If caching is enabled, the client will cache responses for the duration of `cacheTTL` milliseconds.
If `cacheTTL` is 0, caching is disabled:

## Example

```typescript
// disable caching
const client = delegatedRoutingV1HttpApiClient({
  url: 'https://example.org'
  cacheTTL: 0
})({
  logger: defaultLogger()
})
```

### Filtering with IPIP-484

The client can be configured to pass filter options to the delegated routing server as defined in IPIP-484.
The filter options be set globally, by passing them to the client constructor, or on a per-request basis.

## Example

```typescript
import { delegatedRoutingV1HttpApiClient } from '@pkcprotocol/delegated-routing-v1-http-api-client'
import { createLibp2p } from 'libp2p'
import { peerIdFromString } from '@libp2p/peer-id'
import { defaultLogger } from '@libp2p/logger'

// globally set filter options
const client = delegatedRoutingV1HttpApiClient({
  url: 'https://delegated-ipfs.dev',
  filterProtocols: ['transport-bitswap', 'unknown', 'transport-ipfs-gateway-http'],
  filterAddrs: ['webtransport', 'webrtc-direct', 'wss']
})({
  logger: defaultLogger()
})

// per-request filter options
for await (const prov of client.getProviders(CID.parse('bafy'), {
  filterProtocols: ['transport-ipfs-gateway-http'],
  filterAddrs: ['!p2p-circuit']
})) {
  // ...
}
```

# Install

```console
$ npm i @pkcprotocol/delegated-routing-v1-http-api-client
```

## Browser `<script>` tag

Loading this module through a script tag will make its exports available as `HeliaDelegatedRoutingV1HttpApiClient` in the global namespace.

```html
<script src="https://unpkg.com/@pkcprotocol/delegated-routing-v1-http-api-client/dist/index.min.js"></script>
```

# API Docs

- <https://ipfs.github.io/helia-delegated-routing-v1-http-api/modules/_helia_delegated-routing-v1-http-api-client.html>

# License

Licensed under either of

- Apache 2.0, ([LICENSE-APACHE](https://github.com/ipfs/helia-delegated-routing-v1-http-api/blob/main/packages/client/LICENSE-APACHE) / <http://www.apache.org/licenses/LICENSE-2.0>)
- MIT ([LICENSE-MIT](https://github.com/ipfs/helia-delegated-routing-v1-http-api/blob/main/packages/client/LICENSE-MIT) / <http://opensource.org/licenses/MIT>)

# Contribute

Contributions welcome! Please check out [the issues](https://github.com/ipfs/helia-delegated-routing-v1-http-api/issues).

Also see our [contributing document](https://github.com/ipfs/community/blob/master/CONTRIBUTING_JS.md) for more information on how we work, and about contributing in general.

Please be aware that all interactions related to this repo are subject to the IPFS [Code of Conduct](https://github.com/ipfs/community/blob/master/code-of-conduct.md).

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in the work by you, as defined in the Apache-2.0 license, shall be dual licensed as above, without any additional terms or conditions.

[![](https://cdn.rawgit.com/jbenet/contribute-ipfs-gif/master/img/contribute.gif)](https://github.com/ipfs/community/blob/master/CONTRIBUTING.md)
