<div align="center">

<img src="assets/lodatium-logo.svg" alt="Lodatium" width="440">

The plugin book for [Lodatium](https://github.com/psymariux/Lodatium), a Minecraft server written from scratch in Rust.

[![Last commit](https://img.shields.io/github/last-commit/psymariux/lodatium-book)](https://github.com/psymariux/lodatium-book/commits/main)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-yellow.svg)](LICENSE)
[![Server: Lodatium](https://img.shields.io/badge/server-Lodatium-orange)](https://github.com/psymariux/Lodatium)

**[Read the book](https://psymariux.github.io/lodatium-book/)**

[Getting started](https://psymariux.github.io/lodatium-book/getting-started.html) • [Languages](https://psymariux.github.io/lodatium-book/languages/) • [Guides](https://psymariux.github.io/lodatium-book/guides/) • [Follow updates](#follow-updates)

<img src="book/.gitbook/assets/cover-languages.svg" alt="Seven languages, one WebAssembly contract: Rust, Python, JavaScript, Go, Lua, C and C++" width="800">

</div>

> [!IMPORTANT]
> This book describes the plugin API that is being finished on a development branch. It is not on Lodatium's `master` branch yet, so some examples do not compile against `master` today.

Read it at **<https://psymariux.github.io/lodatium-book/>**, or browse the Markdown here on GitHub. The site is built by `site/render.mjs` from `book/` and published with GitHub Pages.

## Contents

| Section | What is in it |
| :-- | :-- |
| [Getting started](book/getting-started.md) | Build the server, install a plugin, choose its permissions. |
| [How a plugin works](book/how-plugins-work.md) | Events, handlers and handles. |
| [Coming from Bukkit, Spigot or Paper](book/bukkit.md) | What stays familiar and what changes. |
| [Languages](book/languages/README.md) | A first plugin and its build command in each language. |
| [Guides](book/guides/README.md) | Commands, scheduler, worlds, inventories, storage and more. |
| [Event reference](book/reference/events/README.md) | 349 events, with their Bukkit names and whether the server fires them. |
| [Call reference](book/reference/api/README.md) | 1375 calls on players, worlds, entities and items. |
| [Datapacks](book/datapacks.md) | What you can do without a plugin. |
| [Troubleshooting](book/troubleshooting.md) | Error messages and fixes. |

## Languages

| [Rust](book/languages/rust.md) | [Python](book/languages/python.md) | [JavaScript](book/languages/javascript.md) | [Go](book/languages/go.md) | [Lua](book/languages/lua.md) | [C](book/languages/c.md) | [C++](book/languages/cpp.md) |
| :-: | :-: | :-: | :-: | :-: | :-: | :-: |

Source files for the examples are in [`examples/`](examples). The Lua example is in [its page](book/languages/lua.md).

## Follow updates

- The site rebuilds on every push to `main`.
- Press **Watch** at the top of the repository page to get notifications.
- Read [CHANGELOG.md](CHANGELOG.md) for a summary of what changed.
- Browse the [commits](https://github.com/psymariux/lodatium-book/commits/main).
- Add the [Atom feed](https://github.com/psymariux/lodatium-book/commits/main.atom) to your feed reader.

## Suggest a fix

Found a mistake or something unclear? [Open an issue](https://github.com/psymariux/lodatium-book/issues) and name the page. You can also send a pull request that edits the Markdown under `book/`.

Do not edit the pages under `book/reference/` by hand. They are generated, so fix the notes in `tools/events/` or `tools/api/` and regenerate.

## Regenerate the reference

The event and call pages are built from the plugin contract in a Lodatium checkout. You need Python 3 and a checkout of the branch that has the API the book describes.

```sh
python3 tools/reference.py --lodatium /path/to/Lodatium
```

The script reads `crates/lodatium-plugin-wit/v0.2` in that checkout and writes `book/reference/`. It stops if the event notes do not match the contract.

## Layout

| Path | Contents |
| :-- | :-- |
| `book/` | The pages, with `SUMMARY.md` as the table of contents. |
| `examples/` | Example plugin sources. |
| `tools/` | The reference generator and the Lua build script. |
| `site/` | The site builder, its style and its script. |
| `.gitbook.yaml` | Tells GitBook where the book is. |

To build the site locally, with Node.js:

```sh
cd site
npm ci --ignore-scripts
npm run build   # writes _site/
```

## License

GPL-3.0, like the Lodatium server. See [LICENSE](LICENSE). `tools/lua/wit_dylib.h` comes from [wasm-tools](https://github.com/bytecodealliance/wasm-tools) and keeps its own license. The fonts and icons on the site are listed in [site/THIRD-PARTY.md](site/THIRD-PARTY.md). Lodatium is derived from Pumpkin; see its [NOTICE](https://github.com/psymariux/Lodatium/blob/master/NOTICE.md).
