---
title: AltStore Source
createTime: 2026/11/09 19:30:05
permalink: /tools/altstore/
pageLayout: doc
aside: false
readingTime: false
comments: false
copyright: false
---

## Overview {#overview}

This is a personal **AltStore source**: a JSON file that sideloading apps read to list apps, versions and update news. It combines two parts:

- Every app from [AltGallery](https://github.com/bebound/AltGallery), a curated list of IPA projects on GitHub maintained by bebound.
- A few apps picked by me, each built directly from its own GitHub Releases, or from its website's download page if it has no releases on GitHub.

The source works with [AltStore](https://altstore.io/), [SideStore](https://sidestore.io/), [LiveContainer](https://github.com/LiveContainer/LiveContainer), [Feather](https://github.com/claration/feather) and other apps that read the AltStore source format.

## Add the Source {#add-the-source}

Source URL:

```text
https://static.lucas04.top/altstore.json
```

::: steps

1. Open the link for your app on the iPhone or iPad where it is installed:

   - [Add to AltStore](altstore://source?url=https://static.lucas04.top/altstore.json)
   - [Add to SideStore](sidestore://source?url=https://static.lucas04.top/altstore.json)
   - [Add to LiveContainer](livecontainer://source?url=https://static.lucas04.top/altstore.json)

2. For any other app, copy the source URL above and add it in the app's source or repository settings.

3. Confirm the source in the app. In AltStore and SideStore, its apps then appear under **Browse** and new releases under **News**. In LiveContainer, the source appears in the **Sources** tab.

:::

## Apps {#apps}

### My Picks {#my-picks}

| App | Description | Requirements |
| --- | --- | --- |
| [GestaltX](https://go.lucas04.top/gestaltx) | My unofficial fork of [huamidev/GestaltX](https://github.com/huamidev/GestaltX), a MobileGestalt editor with region-code tweaks, device presets, a field editor and automatic backups. The fork adds a unified Backups tab, a read-only check for unofficial settings, and builds with the App Group entitlements embedded. | Installs on iOS 26.0+; editing MobileGestalt on the device requires iOS / iPadOS 27.x. |
| [WQ Files](https://github.com/kolbicz/WQFiles) | A file browser, app data manager and cache cleaner that reaches other apps' containers through sandbox escapes, without a jailbreak. It can change or delete other apps' data, so back up first. | iOS 15.0+; on iOS 26, and iOS 27 up to 27.3 beta 1, sign it with an App Group for full access. |
| [WCLab](https://github.com/huami1314/WCLab) | Turns WeChat's experimental features on or off by editing its local experiment cache, without modifying WeChat itself or needing a jailbreak. This may cause WeChat to malfunction, so back up first. | iOS 16.0+; needs iCloud Drive to be usable on the device, or an App Group on iOS versions where that method still works. |
| [LiveContainer](https://github.com/LiveContainer/LiveContainer) | Runs iOS apps without actually installing them. This is the standalone build, without the built-in SideStore. | iOS 15.0+ |
| [SideStore](https://github.com/SideStore/SideStore) | An untethered alternative app store that re-signs and refreshes apps with your own Apple ID, without AltServer. | iOS 15.0+ |
| [Kelivo](https://github.com/Chevey339/kelivo) | A Flutter LLM chat client for mobile and desktop. | iOS 15.0+ |
| [Ksign](https://github.com/Nyasami/Ksign) | An on-device IPA signer and installer, a cleaner take on ESign. | iOS 16.0+; needs your own signing certificate. |
| [Asspp](https://github.com/Lakr233/Asspp) | A multi-account App Store manager that downloads official IPAs, including older versions, from any region. | iOS 17.0+; needs an Apple ID, preferably a secondary one. |
| [Zhihu--](https://github.com/huamurui/zhihu-minus-minus) | A lightweight, ad-free third-party Zhihu client (知乎--) with multiple accounts, a guest mode and dark mode. | iOS 16.4+; the interface is in Chinese. |
| [PPSSPP](https://github.com/hrydgard/ppsspp) | A PSP emulator. | iOS 11.0+ |
| [Provenance](https://github.com/Provenance-Emu/Provenance) | A multi-emulator frontend for Atari, Bandai, NEC, Nintendo, Sega, SNK and Sony consoles. | iOS 16.0+; each download is about 1 GB. |
| [Andarium](https://andarium.net/) | Runs a full Android system (LineageOS) in an app, built on the open-source [Kernarium](https://github.com/imxieyi/Kernarium) engine. | iOS 27.0+ on A14 / M1 or newer; needs the Increased Memory Limit and Extended Virtual Addressing entitlements; each download is about 1 GB. |
| [Twoyi](https://twoyi.app/) | Runs a full Android 13 system in an app, translating Android code ahead of time without JIT. By weishu, the author of KernelSU. | iOS 15.0+; each download is about 600 MB. |
| [JHenTai](https://github.com/jiangtian616/JHenTai) | A manga client for E-Hentai and ExHentai. | iOS 13.0+; the sites' content is mostly for adults. |
| [Spotube](https://github.com/team-spotube/spotube) | An open-source music streaming app. | iOS 14.0+ |

Only stable releases are listed, except for GestaltX, which also includes beta builds of my fork for development use. Beta and nightly builds of the other apps, such as Provenance's `alpha` and Ksign's `beta` releases, are left out.

::: warning GestaltX
GestaltX changes system capability flags, and the effects depend on the device and OS. It backs up the original values before every write, but use it only on devices you own or are authorized to manage. Report problems with the fork's changes to [Lucas04-nhr/GestaltX](https://go.lucas04.top/gestaltx-issues) and all others [upstream](https://github.com/huamidev/GestaltX/issues). When re-signing it, keep its share extension and give the app and the extension the same App Group.
:::

### From AltGallery {#from-altgallery}

The full AltGallery list is included as published. See the [AltGallery README](https://github.com/bebound/AltGallery#available-apps) for the current list. To request an app there, open an issue in that repository.

If an app in my picks has the same bundle identifier as an AltGallery app, my entry is used. Asspp, Zhihu--, WQ Files and WCLab are listed this way: AltGallery also has them, but their versions here come straight from the projects' GitHub Releases. The Zhihu-- entry here also declares the app's privacy permissions and its iOS 16.4 requirement, which AltGallery's entry leaves out. The WQ Files entry lists its actual minimum, iOS 15.0, where AltGallery's says 26.0. This is also why AltGallery's LiveContainer+SideStore is not listed: it shares a bundle identifier with the standalone LiveContainer above, and one source can list only one of them.

## Updates {#updates}

A GitHub Actions workflow rebuilds the source once a day and whenever its configuration changes. It reads the latest AltGallery list and the GitHub Releases or download page of each app I added, then uploads the result only if something changed. Your app refreshes the source on its own schedule, or when you pull to refresh.

The source and its generator are open source:

<RepoCard repo="Lucas04-nhr/lucas04-nhr.github.io" />

## Notes {#notes}

::: note
This source only lists apps and links to their downloads. The IPA files are downloaded from each project's GitHub Releases or, for Twoyi, from its own download server, and icons and screenshots are loaded from GitHub and the projects' own hosts, so those services see your IP address. I do not build, review or sign these apps. Each app keeps its own license, and you install it at your own risk.

The AltGallery list belongs to its maintainer and is released under the MIT License.
:::
