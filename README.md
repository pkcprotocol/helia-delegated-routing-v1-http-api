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

# helia-delegated-routing-v1-http-api

[![ipfs.tech](https://img.shields.io/badge/project-IPFS-blue.svg?style=flat-square)](https://ipfs.tech)
[![Discuss](https://img.shields.io/discourse/https/discuss.ipfs.tech/posts.svg?style=flat-square)](https://discuss.ipfs.tech)
[![codecov](https://img.shields.io/codecov/c/github/ipfs/helia-delegated-routing-v1-http-api.svg?style=flat-square)](https://codecov.io/gh/ipfs/helia-delegated-routing-v1-http-api)
[![CI](https://img.shields.io/github/actions/workflow/status/ipfs/helia-delegated-routing-v1-http-api/js-test-and-release.yml?branch=main\&style=flat-square)](https://github.com/ipfs/helia-delegated-routing-v1-http-api/actions/workflows/js-test-and-release.yml?query=branch%3Amain)

> The Delegated Routing V1 HTTP API powered by Helia

## About

This repo contains a server implementation of the IPFS [Delegated Routing V1 HTTP API](https://specs.ipfs.tech/routing/http-routing-v1/) along with a client that can be used to interact with any compliant server implementation.

# Packages

- [`packages/client`](https://github.com/ipfs/helia-delegated-routing-v1-http-api/tree/main/packages/client) A Delegated Routing V1 HTTP API client
- [`packages/interop`](https://github.com/ipfs/helia-delegated-routing-v1-http-api/tree/main/packages/interop) Interop tests for the Delegated Routing V1 HTTP API server powered by Helia
- [`packages/server`](https://github.com/ipfs/helia-delegated-routing-v1-http-api/tree/main/packages/server) A Delegated Routing V1 HTTP API server powered by Helia

# API Docs

- <https://ipfs.github.io/helia-delegated-routing-v1-http-api>

# License

Licensed under either of

- Apache 2.0, ([LICENSE-APACHE](https://github.com/ipfs/helia-delegated-routing-v1-http-api/blob/main/LICENSE-APACHE) / <http://www.apache.org/licenses/LICENSE-2.0>)
- MIT ([LICENSE-MIT](https://github.com/ipfs/helia-delegated-routing-v1-http-api/blob/main/LICENSE-MIT) / <http://opensource.org/licenses/MIT>)

# Contribute

Contributions welcome! Please check out [the issues](https://github.com/ipfs/helia-delegated-routing-v1-http-api/issues).

Also see our [contributing document](https://github.com/ipfs/community/blob/master/CONTRIBUTING_JS.md) for more information on how we work, and about contributing in general.

Please be aware that all interactions related to this repo are subject to the IPFS [Code of Conduct](https://github.com/ipfs/community/blob/master/code-of-conduct.md).

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in the work by you, as defined in the Apache-2.0 license, shall be dual licensed as above, without any additional terms or conditions.

[![](https://cdn.rawgit.com/jbenet/contribute-ipfs-gif/master/img/contribute.gif)](https://github.com/ipfs/community/blob/master/CONTRIBUTING.md)
