# Writing the guide

The reader runs a business (a nursery, a shop, a studio), not a website. They open the guide when they are stuck on one specific thing, often months later. Everything below follows from that.

## Structure

1. **Cover**: logo, a title that says what it is for ("How to update the Aurora Flowers website"), one sentence on what's inside, "prepared for <name> · <month year>".
2. **Before you start** (one page): how to log in (URL + `/wp-admin`), and four habits as boxes: save, check the result, undo (the curved arrow / Cmd+Z), revisions for an error you already saved (one line, pointing to the "If something goes wrong" chapter). Then the contents.
3. **One chapter per task**, named by what the client wants to do ("Change a photo", "Add a person to the team"), not by WordPress concepts ("Media library", "Custom post types"). Order: most frequent and simplest first, then site-wide parts (header/footer), then admin-only things (form requests, settings).
4. **If something goes wrong** (one chapter, near the end). People who edit the site twice a year are held back by the fear of breaking it more than by not knowing where to click. Write it from the inventory's "Undoing a mistake" section and include only what exists for this role on this site:
   - not saved yet: the undo arrow, or leave without saving;
   - already saved: revisions, with a screenshot of the entry in the editor and one of the revisions screen (slider and restore button). If no entry has a saved version, check that revisions are on before writing about them;
   - a deleted page or post: the trash and how to restore from it;
   - what can't be undone, stated plainly: a media file deleted for good, option pages and settings (no revisions), fields that revisions don't keep. For those, tell the client to write down the old value before changing it;
   - Elementor pages: its own History panel, not the WordPress revisions screen;
   - one closing line: if you can't get back, stop and write to the developer, saying which page you were editing.
5. **What not to touch**: themes, plugins/updates, backup/migration plugins, page slugs, deleting whole sections, users. Say *why* in one clause, and that the developer handles it.

Typical length: 10 to 18 pages. If a chapter needs more than two screenshots, the task is probably two chapters.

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

## Write like a person

The guide goes to someone who will notice if it sounds machine-written, and so will the developer who signs it. Before building the PDF, read the text again and remove these habits (the list follows Wikipedia's "Signs of AI writing"):

- Contrast for effect: "not X, but Y", "not only… but also", "rather than". Say what the thing is.
- Groups of three adjectives or phrases added for rhythm. Use the number of items there really are.
- Praise and sales tone: "simple", "powerful", "seamless", "easily", "in just a few clicks" when it isn't literally few.
- Sentences that end by explaining why something matters ("…, ensuring a consistent look"). Stop at the fact.
- Inflated verbs where "is" or "has" works: "serves as", "features", "offers", "boasts".
- Openers and closers that talk about the text: "In this chapter we will see", "In summary", "Remember that".
- Em dashes. Use a full stop, a comma or a colon.
- Bold scattered through sentences. Bold is for the title of a note; on-screen labels use `.ui`.
- List items that start with a bold label and a colon. Write the item as a sentence.
- Emoji, in headings or anywhere else.
- Curly quotes. Use straight ones.
- Title Case In Headings. Use sentence case.

Short, plain sentences in the client's language are enough. If a sentence would sound odd said aloud to the client at their desk, rewrite it.

The same goes for what you write to the user about the guide, and for any README or message you produce along the way.

## Accuracy checklist

Before building the PDF, check each chapter against the site:

- every labelled button/field exists with that exact label in the screenshots
- step numbers and highlight numbers match one to one
- claims about automatic behaviour match the code (truncation, slider thresholds, formatting stripped, where emails go)
- role-dependent menus (Appearance, Settings) are only described if the client's role can see them
- the login URL is the one the client will use (staging vs production): if unsure, say so to the user
