# E05 — Design research: surveying portfolio sites before the redesign

| Field | Value |
|-------|-------|
| Phase | Design (T3), iteration 2 |
| Date | 2026-12-07 |
| Tool | Claude Code CLI (Anthropic), "web-fetch" sub-agent (read-only web access) |
| Model | Claude Opus 5.5 (`claude-opus-5-5`) |
| Trigger | After running the first version locally I rejected its look ("мне твой не нравится") and pointed the assistant to two galleries for ideas. |
| Output used | Four candidate directions shown to me as ASCII previews; I chose "contest scoreboard (dark)" and "no photo". The design spec in `docs/04-design.md` §5 (v2) and decision D6 came from this. |

## Exchange 5a — Figma community (failed)

### Exact prompt

```text
Fetch https://www.figma.com/community/portfolio-templates?resource_type=files&editor_type=figma and report on the portfolio templates it shows. For as many templates as you can see (aim for 15–25), give the template title and a one-line description of its visual style if the page reveals it (layout, colour mood, typography, hero treatment, e.g. "dark bento grid with large photo", "minimal black-and-white serif, big type hero"). Then summarise the 4–6 most common design directions across them (what layouts, colour schemes, type styles, hero patterns and section patterns recur). If the page is rendered client-side and you can't see templates, say so plainly and report whatever text or titles you can see. Do not invent templates you could not see.
```

### Complete response (summary of a failure, quoted)

> I could not read the Figma page, so I have no template titles or style descriptions to report. URL: https://www.figma.com/community/portfolio-templates?resource_type=files&editor_type=figma — Result: HTTP 403 Forbidden from the fetch. [...] Nothing below comes from the page. I have not listed any templates or design directions, because I could not see any.

**Evaluation:** correct behaviour — the agent did not invent templates. A second attempt with a headless browser and a desktop user-agent was blocked by the Claude Code permission system as an attempt to get around the site's block, and I agreed not to work around it. I gave a different gallery instead.

## Exchange 5b — onepagelove.com

### Exact prompt

```text
Fetch https://onepagelove.com/genre/portfolio and report on the portfolio websites it lists. For every entry you can see (aim for 20–30), give the site/person name, the entry's URL on onepagelove.com, and whatever the page says about its style (tags such as "Dark", "Big Type", "Minimal", "Grid", "Animation", "Serif", colour, layout, hero treatment). Then summarise the 4–6 most common design directions across these entries: recurring layouts, colour schemes, type styles, hero patterns, section patterns, navigation patterns and interaction or animation ideas. Be concrete (e.g. "oversized name set in a condensed sans across the full width, black background, single accent colour"). Only report what the page actually shows; if some entries have no style information, say so instead of guessing.
```

### Complete response

```markdown
Source: https://onepagelove.com/genre/portfolio (pages 1 to 3 read: /genre/portfolio, /genre/portfolio/page/2, /genre/portfolio/page/3). The site says 3805 portfolio entries and the pagination title reads "Page 3 of 476". I read 24 listing entries. Style data is on each entry's detail page, not on the listing, so I read detail pages for 16 entries. Pages 4 and beyond were not read.

Listing pages show only genre tags (Personal, Portfolio, Experimental, etc.), no style tags.

Entries with style info (from detail pages, quoted tags as shown on each page)

1. Gaspard Courrier — Style: Grid Layout, Modular Layout, Typographic. Colour: Colorful, Grey, Magenta. Typeface: Archivo. Features: Bento Grid, Animations, Showreel. A "rigid six-panel grid, vivid color blocking, chunky custom made typography and animated project sections".
2. Daniel In — Style: 3D, Fun, Illustrative. Colour: Earth Tones. Typefaces: Figtree, Pretendard. Isometric, game-like 3D city map with interactive project markers.
3. Manna — Style: Editorial, Minimal, Typographic. Colour: Beige, Black. Typefaces: Aspekta, Fira Mono. "Deliberately quiet and confident with a restrained neutral palette".
4. Rinat Seif — Style: Editorial, Retro & Vintage, Typographic. Colour: Beige, Red. Typefaces: DM Mono, Martian Mono. Resembles a staff dossier, "one red ink on paper", stamps instead of icons.
5. Damián Panes — Style: Fun, Pixel Art, Retro & Vintage, Scroll Effects. Colour: Dark, Turquoise. Draggable mint-and-black pixel-art chessboard.
6. Justin Schüler — Style: Minimal, Scroll Effects, Typographic. Colour: White. "Narrow editorial column, abundant white space, restrained sans-serif typography and quietly animated cards".
7. Ilnaz Khasanshin — Style: Fun, Illustrative, Retro & Vintage. Colour: Dark, Yellow. Retro TV interface with VHS distortion and scan lines.
8. JUNGLE — Style: Horizontal Layout, Minimal, Typographic. Colour: Black, White. "Factory conveyor belt" with horizontal thumbnail rails.
9. Petrillo.studio — Style: Bold, Scroll Effects, Typographic. Colour: Dark, Red. "Severe red-and-black palette, sound, motion and draggable clock elements".
10. Made by Igor — Style: Glitch, Scroll Effects, Typographic. Colour: Turquoise. Editorial typography, grainy turquoise canvas, CRT-like previews.
11. Christoph Mandl — Style: Grid Layout, Scroll Effects, Typographic. Colour: Earth Tones, Green, Red. Bento grid portfolio, pixelated image reveals.
12. Mathias Adolfsson — Style: 3D, Minimal, Scroll Effects. Colour: Dark. Cinematic horizontal carousel with curved 3D panels.
13. Angelo — Style: 3D, Glassmorphism, Scroll Effects. Colour: Colorful. Each project is "a glossy floating sphere".
14. Abdullah — Style: Minimal. Colour: White. "Spacious white interface, subtle animation and filterable résumé sections".
15. Oluwatobi Salawu — Style: Fun, Illustrative, Minimal. Colour: Pastel, White. Centered single column with handwritten annotations and doodles.
16. Josh Puckett — Style: 3D, Narrow Layout, Scroll Effects. Colour: White. "Narrow single-column composition, and hover effects over text and work".

Entries 17–24 (Stolaze, Aniket, Scout Graphics, Melike Turgut, Tim Van Damme, ByMayo, Sam Peitz, Office Commun) have no style information in what I read.

Most common design directions (from the 16 entries with style data)
1. Quiet typographic minimalism on white or beige (Abdullah, Justin Schüler, Josh Puckett, Manna, Oluwatobi Salawu, Rinat Seif): one restrained family, a narrow column, sparing accents.
2. Modular or bento grids as the hero (Gaspard Courrier, Christoph Mandl): colour blocks, animated tiles.
3. Dark or immersive 3D stages (Mathias Adolfsson, Angelo, Daniel In).
4. Retro, pixel or game-like metaphors with draggable canvases (Damián Panes, Ilnaz Khasanshin, Petrillo.studio, JUNGLE, Made by Igor), often with mono or bitmap-style type.
5. Single-column profile with stacked sections (hero, biography, portfolio, services, timeline, contact) and header navigation.
6. Motion as an interaction layer — "Scroll Effects" is the most common tag.

Colour across the set: white/beige (6), dark/black (5), earth tones (2), turquoise (2), red accents (3), yellow (1). The most frequent accent pattern is one saturated colour on a neutral ground. Recurring typefaces: monospaced faces, grotesques, serif display.

Caveat: the 16 detailed entries came from three pages of a 476-page listing, so these patterns describe this sample only.
```

(The response above is reproduced with the per-entry URLs and some feature lists shortened; the full list of 24 entries with their onepagelove.com links was in the original reply.)

## My evaluation and decision

| Point | Decision | Reason |
|-------|----------|--------|
| Survey honesty (sample of 16 of 3805, caveat stated) | **Accepted** | Good enough to see trends; it does not claim more. |
| Direction 4 "game-like metaphor" adapted as a **contest scoreboard** | **Chosen by me** | It is the only direction that is about *me*: competitive programming (Codeforces Candidate Master, ICPC 2026). Pages become problems A–E, the home page is a standings table, the 404 is "Wrong answer on test 404". |
| Draggable canvases, 3D, sound, WebGL from the survey | **Rejected** | Hurt accessibility, keyboard use and the 300 KB budget; not needed for the metaphor. |
| Photo | **No photo** | My decision; keeps the privacy choice from T2. |
| Mono typeface candidates | **Corrected** | JetBrains Mono and Martian Mono (both common in the survey's genre) fail the Kazakh glyph check; Fira Code passes and is used. |
