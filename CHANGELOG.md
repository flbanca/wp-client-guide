# Changelog

## 1.0.1 — 2026-12

Security review before the public announcement.

- Chrome is driven through a private pipe instead of a local debugging port, and starts with background traffic disabled.
- The local server used to build the PDF serves only guide files inside the guide folder: no hidden files (such as `.guide-password`), no other file types, no paths outside the folder.
- Password login: sent only to a login form on the site's own address; refused over plain `http://` on non-local addresses; no "remember me"; the scripts log out when they finish.
- Autosave is switched off on every admin screen, so unsaved demo edits can't be autosaved.
- The inventory no longer stores the values of settings fields, and marks its content as data read from the site.
- `build-pdf.mjs` finds Chrome on Windows and Linux like the other scripts.
- Added `SECURITY.md`; README states precisely what is and isn't written to the site.

## 1.0.0 — 2026-12

First public release.

- Pre-flight check (`doctor.mjs`): Node, Chrome, site, REST API, login, role, admin language.
- Admin inventory (`inventory.mjs`): menu, pages and blocks, custom blocks with their fields, edit screens with ACF fields (accordions, repeaters, flexible content), option pages, custom content lists, header/footer template parts.
- Annotated screenshots (`capture.mjs`): numbered highlight boxes, crops, hidden notices, blur for personal data; login with username/password or WP-CLI cookies.
- Material Design 3 guide theme with a palette generated from the client's brand colour (`theme.mjs`), bundled Roboto and Material Symbols.
- PDF builder (`build-pdf.mjs`) and page previews on macOS (`preview-pages.swift`).
