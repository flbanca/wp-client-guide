# Shots config for `capture.mjs`

`shots.mjs` is an ES module exporting one object. Paths are relative to the config file.

```js
export default {
  baseUrl: "https://staging.example.com",     // must be the site's own address (its "siteurl")
  // Login: one of
  user: "guide-account", passwordFile: ".guide-password",   // or env WP_GUIDE_PASSWORD; never the password itself
  // cookieCommand: "wp eval '...'",          // local sites with WP-CLI: prints "name=value; name2=value2"
  // cookieFile: "cookie.txt",                // same content in a file (expires after a while)
  outDir: "img",
  viewport: { width: 1440, height: 960, scale: 1.5 },  // scale 1.5 keeps text crisp in print
  color: "#ff2d6f",                           // highlight colour, should match --accent in the guide
  hideCss: "#wpbody-content > .notice, .wrap > .notice, .update-nag { display: none !important; }",
  stepTimeout: 30,                            // seconds per browser step
  shots: [ /* see below */ ],
};
```

## A shot

```js
{
  id: "04-gallery",                 // file name: img/04-gallery.jpg (prefix with order)
  url: "/wp-admin/post.php?post=52&action=edit",
  editor: true,                     // wait for the block editor canvas (post/page/site editor)
  wait: 2500,                       // ms after navigation (raise for the site editor: ~5000)
  prepare: "await H.select('my/gallery');",   // optional async JS run in the page
  scrollTo: "H.c('.gallery-add')", // element to scroll into view
  scrollBlock: "center",            // or "start" when the top of a tall element matters
  highlights: [                     // numbered 1, 2, 3… in this order; null skips a number
    "H.c('.gallery-add')",
    "H.all('.item-tools', true).slice(-1)[0]",
  ],
  highlightPad: 6,
  clip: "H.t('#my_field').closest('tr')",   // optional: crop to this element (+ pad)
  pad: 24,
  hideCss: "...",                   // extra CSS for this shot only
}
```

Every expression runs in the page and must evaluate to an Element (or null). The helper object `H`:

| Helper | Returns |
| --- | --- |
| `H.t(sel)` | element in the top document (admin chrome, sidebar, menus) |
| `H.c(sel)` | element in the editor canvas iframe (block content); falls back to the top document |
| `H.all(sel, inCanvas)` | array of matches |
| `H.text(sel, text, inCanvas)` | first match whose text contains `text` |
| `H.label(text)` | sidebar control whose `<label>` contains `text` (TextControl, SelectControl…) |
| `H.button(...labels)` | the *visible* button or button-like link whose text starts with one of the labels, e.g. `H.button('Publish', 'Update')`. Editors keep hidden duplicates of their buttons, so prefer this to a plain selector. |
| `H.select(blockName, index)` | selects a block and opens the block settings sidebar (async) |
| `H.wait(ms)` | async delay |

Highlights are clamped to the viewport. A highlight that isn't found or is off-screen is reported as a warning, so fix it rather than shipping an image whose numbers don't match the text.

The script navigates to `about:blank` between shots and auto-accepts "leave page?" dialogs, so unsaved demo edits never stick and editors don't block each other.

## Logging in

**Username and password** (works on any site): `user` + `passwordFile` (or `WP_GUIDE_PASSWORD`). The script fills in `wp-login.php` and checks it reached the admin. It sends the password only to a login form on the site's own address, refuses plain `http://` on non-local addresses (`allowInsecureHttp: true` overrides this, at the user's risk), and logs out when it finishes. It stops with a clear message on a custom login URL, a captcha or a two-factor prompt. Use a temporary account with the client's role and a neutral display name (it shows in the admin bar), and delete it when the guide is done.

**Cookies via WP-CLI** (local sites, no password at all):

```js
cookieCommand: `wp --path=/path/to/wordpress eval '$u = get_users( array( "role" => "administrator", "number" => 1 ) )[0]; $e = time() + 7200; echo AUTH_COOKIE . "=" . wp_generate_auth_cookie( $u->ID, $e, "auth" ) . "; " . LOGGED_IN_COOKIE . "=" . wp_generate_auth_cookie( $u->ID, $e, "logged_in" );'`,
```

This opens a real session for that user, valid until the expiry you set (2 hours above). To capture what an Editor sees, select a user with that role instead (`get_users( array( "role" => "editor", … ) )`).

**Local by Flywheel**: the system `wp` can't reach Local's MySQL socket. Wrap it in a small script that passes the socket (found under `~/Library/Application Support/Local/run/<site-id>/mysql/mysqld.sock`; `<site-id>` is in `~/Library/Application Support/Local/sites.json`):

```sh
#!/bin/zsh
SOCK="$HOME/Library/Application Support/Local/run/<site-id>/mysql/mysqld.sock"
exec php -d mysqli.default_socket="$SOCK" -d pdo_mysql.default_socket="$SOCK" "$(command -v wp)" --path="/path/to/app/public" "$@"
```

The `baseUrl` must be the site's own `siteurl` (e.g. `http://localhost:10010` as stored in WordPress, not a `.local` alias) or the cookies won't apply.

## WordPress recipes

| What | Expression |
| --- | --- |
| Admin menu item | `H.t('#menu-pages > a')`, `H.t('#menu-posts-<cpt> > a')`, `H.t('#menu-appearance > a')` |
| Admin submenu link | `H.t('#menu-appearance a[href="site-editor.php"]')` |
| Row in a list table | `H.text('a.row-title', 'About us')` |
| Custom list column cell | `H.t('td.column-<column_key>')` |
| Save button (post editor) | `H.t('.editor-post-publish-button__button, .editor-post-publish-button')` |
| A paragraph in the canvas | `H.all('p[contenteditable="true"]', true).find((x) => x.textContent.length > 120)` |
| Sidebar field of a selected block | `prepare: "await H.select('ns/block')"` + `H.label('Field label')` |
| Whole sidebar panel | `H.label('Field label').closest('.components-panel__body')` |
| Settings field row (cropped) | `highlights: ["H.t('#option_id')"]`, `clip: "H.t('#option_id').closest('tr')"`, `pad: 40` |
| Revisions entry in the editor sidebar | `H.all('.editor-post-panel__row').find((r) => r.textContent.trim().startsWith('Revisions'))` (use the label in the admin language) |
| Revisions screen | `url: "/wp-admin/revision.php?revision=<id>"`, `highlights: ["H.t('.revisions-controls .wp-slider')", "H.t('input.restore-revision')"]`. Pick an older revision: on the latest one the restore button is disabled |
| Site editor nav item | `H.text('a, button, [role=button]', 'Patterns')` |

Classic editor and custom fields (ACF and similar):

| What | Expression |
| --- | --- |
| Title field / Update button / featured image | `H.t('#titlewrap')`, `H.t('#publish')`, `H.t('#postimagediv')` |
| A box under/next to the editor, by its title | `H.all('.postbox').find((b) => ((b.querySelector('h2') \|\| {}).textContent \|\| '').includes('Box title'))` |
| ACF field by name (names are in `inventory.json`) | `H.t('.acf-field[data-name="field_name"]')` |
| Open an ACF accordion (in `prepare`) | `const a = H.t('.acf-field[data-name="acc_name"]'); if (!a.classList.contains('-open')) { a.querySelector('.acf-accordion-title').click(); await H.wait(500); }` |
| Repeater "Add row" / last row | `….querySelector('.acf-actions [data-event="add-row"]')`, `[...….querySelectorAll('tbody > tr.acf-row:not(.acf-clone)')].slice(-1)[0]` |
| Flexible content: open the layout list (in `prepare`) and highlight it | click `….querySelector('.acf-actions [data-name="add-layout"]')`, then `H.t('.acf-fc-popup')` |
| Reveal a conditional field (in `prepare`) | `const i = H.t('.acf-field[data-name="switch"] input[type=checkbox]'); if (!i.checked) i.click();` |
| Custom post type menu / plugin or options page menu | `H.t('#menu-posts-<post_type> > a')`, `H.t('#toplevel_page_<page-slug> > a')` |

Elementor (`editor: "elementor"`; the preview iframe counts as the canvas, so `H.c()` works):

| What | Expression |
| --- | --- |
| Open the builder | `url: "/wp-admin/post.php?post=<ID>&action=elementor"`, `editor: "elementor"`, `wait: 5000` |
| Select an element so its panel opens (in `prepare`) | `const w = H.c('.elementor-widget-heading'); w.scrollIntoView({ block: 'center' }); await H.wait(600); w.click(); await H.wait(1500);` |
| The element / its panel / the save button | `H.c('.elementor-widget-heading')`, `H.t('#elementor-panel')`, `H.button('Publish', 'Update')` (use the labels of the admin language) |
| Other widgets | `.elementor-widget-text-editor`, `.elementor-widget-button`, `.elementor-widget-image`, or `.elementor-widget-<widget-type>` from the inventory |
| A custom widget (type from the inventory) | `H.c('.elementor-widget-<type>')`; for page-wide widgets highlight the panel instead of the widget, the box on the preview is of little help |
| Open the last panel section, usually the list of items (in `prepare`, after selecting) | `const secs = H.all('#elementor-panel .elementor-control-type-section'); const last = secs[secs.length - 1]; if (last && !last.classList.contains('e-open') && !last.classList.contains('elementor-open')) { last.click(); await H.wait(900); }` |
| Open the first item of a list (repeater) | `const t = H.t('#elementor-panel .elementor-repeater-row-item-title'); if (t) { t.click(); await H.wait(900); }` |
| Section title / open item's fields / "Add item" | `H.all('#elementor-panel .elementor-control-type-section').slice(-1)[0]`, `H.t('#elementor-panel .elementor-repeater-row-controls.editable')`, `H.t('#elementor-panel .elementor-repeater-add')` (not `H.button('Add Item')`: the top bar has a button with the same hidden label) |
| Hide the floating Structure panel | `hideCss: "#elementor-navigator { display: none !important; }"` |
| "Edit with Elementor" in a list (row actions show only on hover) | `hideCss: ".row-actions { left: 0 !important; position: static !important; }"`, then `H.text('.row-actions a', 'Elementor')` |

Selecting an element doesn't change the page; don't type into Elementor fields during capture.

Blur personal data in one shot: `hideCss: ".wp-list-table tbody td:not(:first-child) { filter: blur(6px); }"`.

Useful URLs:

- page/post editor: `/wp-admin/post.php?post=<ID>&action=edit` (IDs via `wp post list --post_type=page --fields=ID,post_name`)
- site editor home: `/wp-admin/site-editor.php`
- patterns / template parts list: `/wp-admin/site-editor.php?p=%2Fpattern`
- edit a template part: `/wp-admin/site-editor.php?postType=wp_template_part&postId=<theme>%2F%2F<slug>&canvas=edit`

Showing an "add item" flow: click the add button in `prepare` (`H.c('.add-button').click(); await H.wait(900);`), then highlight the new empty item. It's never saved.

Focus states: `el.focus()` in `prepare` can reveal hover-only UI that also shows on `:focus`.

## Checking the result

Read every JPEG. Common problems:

- an admin notice (e.g. "you are using an auto-generated password") pushes content down → `hideCss`
- the box is on the right element but the useful part is off-screen → change `scrollTo` / `scrollBlock`
- a very tall element gets a huge box → highlight a smaller child
- personal data visible (real emails, phone numbers, form submissions) → `clip`, `hideCss`, or demo content
