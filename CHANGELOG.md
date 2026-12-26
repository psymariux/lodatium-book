# Changelog

Changes to the book, newest first.

## 2026-12-26

- The API in this book is now on Lodatium's `master` branch. Plugins built before it have to be rebuilt, and in Rust the calls that change game rules, the difficulty, the world border and player visibility now need `.await`.
- The site moves softly between pages: the menu keeps its place, its highlight slides to the new page, and tabs, details and search open gently. New search icon.
- Corrections found by writing the same plugin in Rust, Python and Lua: how Lua plugins store data, where the Lua build looks for its tools, Python editor stubs, the Rust toolchain, playing sounds, and what the data folder is called.
- The book is published at <https://psymariux.github.io/lodatium-book/>, rebuilt on every push.
- First publication of the Lodatium plugin book: getting started, seven language pages, guides, and the event and call reference.
- The event reference marks 33 more events as fired, and says for each one what a cancel does. Four stay unfired: sculk-bloom, vault-display-item, experience-orb-merge and player-armor-stand-manipulate.
