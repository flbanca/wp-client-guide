# Changelog

## 1.3.0 (December 2026)

Both changes come from a comment on the LinkedIn post that announced the skill.

- The guide has a chapter on undoing a wrong change. The inventory checks what the account has (revisions per content type, the trash, whether deleting a media file is permanent) and the chapter covers only that.
- The README and the final message suggest a test with the client, who follows the PDF alone, before the guide is sent.
- The Italian example has the new chapter. The English example doesn't yet.

## 1.2.1 (December 2026)

- README: a three-step summary at the top, a simpler way to create the password file, and the PowerShell commands for Windows.

## 1.2.0 (December 2026)

- Italian is now the main language of the documentation; the English README is in `README.en.md`.
- New Italian example, `examples/fiori-aurora`, next to the English one.
- The editor's "Welcome" tour, shown to every new account, is now closed before taking screenshots.
- `references/writing.md` has a list of machine-writing habits to remove from the guide text.

## 1.1.0 (December 2026)

Elementor and sites built around custom content types, after a test on a real Elementor + WPML site.

- Inventory: detects entries built with Elementor (and flags other page builders), catalogues the custom widgets with their fields, maps which pages use them (read from the public pages), and opens the builder on the pages that show them. `--only elementor` re-runs just this part.
- Inventory: finds content types that are hidden from the REST API through their list screens, and opens one entry of each.
- Inventory: reads labels and buttons of custom (non-ACF) metaboxes; drops technical boxes and noise from column headers.
- Inventory: copes with sites that print PHP notices into their API responses, and says so.
- Capture: `editor: "elementor"` waits for the builder; `H.c()` reaches into the Elementor preview; new `H.button()` finds the visible button by its text. Elementor's own autosave is switched off.
- Recipes for Elementor and for hover-only row actions in `references/shots.md`.

## 1.0.1 (December 2026)

Security review before the public announcement.

- Chrome is driven through a private pipe instead of a local debugging port, and starts with background traffic disabled.
- The local server used to build the PDF serves only guide files inside the guide folder: no hidden files (such as `.guide-password`), no other file types, no paths outside the folder.
- Password login: sent only to a login form on the site's own address; refused over plain `http://` on non-local addresses; no "remember me"; the scripts log out when they finish.
- Autosave is switched off on every admin screen, so unsaved demo edits can't be autosaved.
- The inventory no longer stores the values of settings fields, and marks its content as data read from the site.
- `build-pdf.mjs` finds Chrome on Windows and Linux like the other scripts.
- Added `SECURITY.md`; README states precisely what is and isn't written to the site.

## 1.0.0 (December 2026)

First public release.

- Pre-flight check (`doctor.mjs`): Node, Chrome, site, REST API, login, role, admin language.
- Admin inventory (`inventory.mjs`): menu, pages and blocks, custom blocks with their fields, edit screens with ACF fields (accordions, repeaters, flexible content), option pages, custom content lists, header/footer template parts.
- Annotated screenshots (`capture.mjs`): numbered highlight boxes, crops, hidden notices, blur for personal data; login with username/password or WP-CLI cookies.
- Material Design 3 guide theme with a palette generated from the client's brand colour (`theme.mjs`), bundled Roboto and Material Symbols.
- PDF builder (`build-pdf.mjs`) and page previews on macOS (`preview-pages.swift`).
