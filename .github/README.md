<p align="center">
  <img src="../apps/game/site/icons/icon-192.png" width="88" alt="Paiol">
</p>

<h1 align="center">Paiol</h1>

<p align="center"><strong>Build a cozy farmstead in the Brazilian countryside, piece by piece, until it becomes a village.</strong></p>

<p align="center">
  <a href="https://gamestudio42.github.io/paiol/"><img src="https://img.shields.io/badge/Play-c72d65?style=for-the-badge&labelColor=4a1226&color=c72d65" alt="Play Paiol"></a>
  <a href="https://github.com/gamestudio42/paiol/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/gamestudio42/paiol/ci.yml?branch=main&style=for-the-badge&labelColor=4a1226&label=CI" alt="CI status"></a>
  <a href="https://github.com/gamestudio42"><img src="https://img.shields.io/badge/Game_Studio_42-4a1226?style=for-the-badge&labelColor=4a1226&color=1f4f9c" alt="Game Studio 42"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0--or--later-ffd04a?style=for-the-badge&labelColor=4a1226" alt="License: AGPL-3.0-or-later"></a>
</p>

<p align="center">
  The countryside of São Paulo, around 1890. Start with a house, plant the field, fill the barn, and watch
  neighbours arrive, a church go up and the feasts begin. Played entirely with the mouse. In Portuguese.
</p>

<p align="center"><img src="../docs/screenshots/cantinho.jpg" alt="A small farmstead with its house, barn and yard" width="800"></p>

> **Alpha 0.1.0.** The balance is still being tested, and things may change.

| | |
| --- | --- |
| <img src="../docs/screenshots/montar.jpg" alt="Placing a piece of the house"> | <img src="../docs/screenshots/por-dentro.jpg" alt="Inside the house, with the roof off"> |
| <img src="../docs/screenshots/colheita.jpg" alt="The family harvesting the field"> | <img src="../docs/screenshots/sao-joao.jpg" alt="Saint John's feast at night"> |

## Play

Open **[gamestudio42.github.io/paiol](https://gamestudio42.github.io/paiol/)** in Chrome or Edge and press
**Instalar no computador**. The game gets its own icon and works without internet. What you build is saved
by itself, on your computer, and stays when a new version arrives.

On Windows, you can also download the installer from the
[latest release](https://github.com/gamestudio42/paiol/releases): extract the whole zip, open **Instalar Paiol**, and
play without internet from the start. The browser version and the installed one keep separate farmsteads.

## Develop

Requires Node.js 22+ and pnpm.

```sh
pnpm install
pnpm dev       # http://localhost:5342
pnpm site      # _site, the installable version for the public link
pnpm run pc    # _pc/Paiol, a folder that installs on Windows without internet
```

## Licence

The code is `AGPL-3.0-or-later` ([LICENSE](../LICENSE)). The art, the name and the logo are not: see
[LICENSING.md](../LICENSING.md) and [THIRD-PARTY.md](../THIRD-PARTY.md).
