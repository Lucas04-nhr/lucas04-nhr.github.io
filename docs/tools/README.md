---
title: Tools
createTime: 2026/02/01 22:18:28
permalink: /tools/
readingTime: false
copyright: false
aside: false
comments: false
externalLinkIcon: false
---

## Status Badges {#status-badges}

::: flex center end

[![GitHub commit activity](https://img.shields.io/github/commit-activity/t/Lucas04-nhr/lucas04-nhr.github.io?logo=github)](https://github.com/Lucas04-nhr/lucas04-nhr.github.io/graphs/commit-activity)

[![Page build status](https://github.com/Lucas04-nhr/lucas04-nhr.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/Lucas04-nhr/lucas04-nhr.github.io/actions/workflows/deploy.yml)

[![GitHub last commit](https://img.shields.io/github/last-commit/Lucas04-nhr/lucas04-nhr.github.io?display_timestamp=committer&logo=github)](https://github.com/Lucas04-nhr/lucas04-nhr.github.io/commits/main)

:::

## Backgrounds {#backgrounds}

Here's the monthly updated background images of ::arcticons:zenless-zone-zero::Zenless Zone Zero. You can use them as wallpapers or for other purposes.

::: flex around center

![For desktop devices](https://static.lucas04.top/background.jpg)

![For mobile devices](https://static.lucas04.top/background_mobile.jpg)

:::

::: note
The images are collected from the official website. All rights reserved by ::simple-icons:mihoyo =3em::, as well as its affiliates and subsidiaries.

The link here is only for sharing and downloading, not for commercial use. The copyrightholder may request to remove the link at any time. Please contact me if you have any questions.
:::

## Useful Tools {#useful-tools}

Here lists some tools for development and debugging.

::: note
The following tools are not only hosted on this site. Some external tools behind ::devicon:cloudflare:: **Cloudflare access** are also included, which may use specific email to log in. Contact me if you want to have a try.
:::

<LinkCard
  title="Helios Assistant"
  icon="mdi:cards-outline"
  href="/tools/helios-assistant/">
Import and export UIGF JSON, merge archives, and view account and pool statistics.
</LinkCard>

<LinkCard
  title="AltStore Source"
  icon="mdi:apple-ios"
  href="/tools/altstore/">
Sideload apps from AltGallery and my own picks with AltStore, SideStore and similar apps.
</LinkCard>

<LinkCard
  title="VERT Image Converter"
  icon="mdi:image-edit-outline"
  href="https://go.lucas04.top/vert">
Convert images to different formats.
</LinkCard>

<LinkCard
  title="Bento PDF Toolbox"
  icon="streamline-plump:convert-pdf-1"
  href="https://go.lucas04.top/pdf">
Convert PDF files to different formats.
</LinkCard>

## Network Tools {#network-tools}

Each tool has its own page and runs in your browser, so it measures your real route.

::: note
Each tool runs when its page opens. Speed Test can use several hundred megabytes of data. Many of the tools contact third-party services directly, and those services see your IP address. See the [Privacy Policy](/legal/privacy/#network-tools) for what each tool reads and contacts.
:::

<LinkCard
  title="Region Detection"
  icon="mdi:map-marker-question-outline"
  href="/tools/region-detect/">
Detect the region of the current network connection.
</LinkCard>

<LinkCard
  title="Speed Test"
  icon="mdi:speedometer"
  href="/tools/speed-test/">
Measure download, upload, latency, and bufferbloat.
</LinkCard>

<LinkCard
  title="EgressLens"
  icon="mdi:source-branch"
  href="/tools/egress-lens/">
Find every egress IP your traffic uses, including WebRTC and IPv6 leaks.
</LinkCard>

<LinkCard
  title="Who Are You"
  icon="mdi:incognito"
  href="/tools/who-are-you/">
See what websites can learn about you, and whether a VPN or proxy shows.
</LinkCard>

<LinkCard
  title="Unlock Check"
  icon="mdi:lock-open-check-outline"
  href="/tools/unlock-check/">
Check which streaming and AI services work on your IP.
</LinkCard>

<LinkCard
  title="CDN Radar"
  icon="mdi:radar"
  href="/tools/cdn-radar/">
See which location of each major CDN serves you, and check any website's CDN.
</LinkCard>

<LinkCard
  title="DNS Test"
  icon="mdi:dns-outline"
  href="/tools/dns-test/">
Find the fastest public DNS resolver from your network.
</LinkCard>

<LinkCard
  title="IPv6 Test"
  icon="mdi:numeric-6-box-outline"
  href="/tools/ipv6-test/">
Check IPv6 support and compare it with IPv4.
</LinkCard>

These tools use an open-source backend running on Cloudflare Workers:

<RepoCard repo="Lucas04-nhr/ip-test" />
