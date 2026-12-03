# Writing the guide

The reader runs a business (a nursery, a shop, a studio), not a website. They open the guide when they are stuck on one specific thing, often months later. Everything below follows from that.

## Structure

1. **Cover**: logo, a title that says what it is for ("How to update the Aurora Flowers website"), one sentence on what's inside, "prepared for <name> · <month year>".
2. **Before you start** (one page): how to log in (URL + `/wp-admin`), and four habits as boxes: save, check the result, undo (the curved arrow / Cmd+Z), revisions for an error you already saved. Then the contents.
3. **One chapter per task**, named by what the client wants to do ("Change a photo", "Add a person to the team"), not by WordPress concepts ("Media library", "Custom post types"). Order: most frequent and simplest first, then site-wide parts (header/footer), then admin-only things (form requests, settings).
4. **What not to touch**: themes, plugins/updates, backup/migration plugins, page slugs, deleting whole sections, users. Say *why* in one clause, and that the developer handles it.

Typical length: 10–18 pages. If a chapter needs more than two screenshots, the task is probably two chapters.

## A chapter

```html
<section class="chapter" id="gallery">
  <div class="chapter-head">
    <span class="chapter-icon"><i class="ms" style="--i:url(icons/photo_library.svg)"></i></span>
    <div><span class="chapter-label">Chapter 4</span><h2>The photo gallery</h2></div>
  </div>
  <p class="lead">Where it lives, and what you can do there, in one or two sentences.</p>
  <ol class="steps">
    <li class="has-n"><span class="n">1</span> Click <span class="ui">Add photos</span> at the end of the grid…</li>
    <li class="has-n"><span class="n">2</span> Each photo has three buttons: …</li>
    <li>Click <span class="ui">Save</span>.</li>          <!-- step without a number on the image -->
  </ol>
  <figure class="shot"><img src="img/04-gallery.jpg" alt="…"></figure>
  <div class="note tip"><strong>Removing isn't deleting</strong> …</div>
</section>
```

- Pick one icon per chapter from `icons/` (Material Symbols, e.g. `edit`, `image`, `photo_library`, `group`, `mail`, `inbox`, `web`, `settings`, `block`, `reviews`, `shopping_cart`, `event`). More: download from `https://cdn.jsdelivr.net/npm/@material-symbols/svg-400@0.49.0/rounded/<name>.svg` into `icons/`.
- `<span class="n">N</span>` = highlight N on the screenshot. Steps that aren't marked on the image are plain `<li>`.
- Use `<span class="ui">` for every label exactly as it appears on screen, in the admin's language.
- `.shot-pair` puts two navigation screenshots side by side (e.g. "click Patterns" → "choose Header").
- Wrap a group of steps and its screenshot in `<div class="keep">…</div>` when a page break would separate them.
- `.note.tip` for useful extras, `.note.warn` for things that can go wrong. One or two per chapter at most, or they stop being read.
- Keyboard keys: `<kbd>Shift</kbd> + <kbd>Enter</kbd>`.

## Tone

- Address the reader the way the developer does (in Italian usually *tu*). Short sentences, active voice, present tense.
- One action per step. Start with the verb ("Click…", "Scroll to…").
- Explain the *why* only when it prevents a mistake ("these are the same on every page, so they're changed from the site editor").
- No jargon: "the column on the right", not "the block inspector"; "the part at the bottom of the site", not "footer template part" (use the technical label only where it's the on-screen label to click).
- Mention what happens automatically so the client doesn't fight it ("paste the whole review: the site shows only the beginning").
- Where something needs the developer, say so plainly ("write to me and I'll take care of it").

## Accuracy checklist

Before building the PDF, check each chapter against the site:

- every labelled button/field exists with that exact label in the screenshots
- step numbers and highlight numbers match one to one
- claims about automatic behaviour match the code (truncation, slider thresholds, formatting stripped, where emails go)
- role-dependent menus (Appearance, Settings) are only described if the client's role can see them
- the login URL is the one the client will use (staging vs production): if unsure, say so to the user
