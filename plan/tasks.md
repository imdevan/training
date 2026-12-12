## Feature 1: games 
- [x] 1.1 turn games.mdx Cards into Collapsible Cards
  - [x] 1.1.0 add `CollapsibleCard.astro` (glass `Card` wrapping an animated `<details>`, `title` / `id` / `open` props) and convert all games.mdx Cards to it
  - [x] 1.1.1 should use same url hash logic as cues
    - [x] 1.1.1.1 id in the url -> scroll to and open card
    - [x] 1.1.1.2 card ids are slugified from the title (e.g. `/training/games/#fetch`), overridable with `id`; hashes of headings inside a card also open it
    - [x] 1.1.1.3 cues had no hash logic yet, so it lives in a shared `src/scripts/accordion.ts` used by both `Cue` and `CollapsibleCard`
  - [x] 1.1.2 use same animation easing and timing as cues
    - [x] 1.1.2.1 open/close logic moved out of `Cue.astro` into `src/scripts/accordion.ts` and reused as-is; cards reuse the `.cue-accordion` / `.cue-content-wrapper` styles (300ms `cubic-bezier(0, 0, 0.2, 1)`)
