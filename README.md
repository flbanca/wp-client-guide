# WordPress Client Guide

**A Claude Code skill that writes the "how to update your website" manual for your clients, with real, annotated screenshots of *their* WordPress admin.**

🇮🇹 [Leggi in italiano](README.it.md)

You hand over a site, and a week later the client asks how to change the opening hours, where the footer is, why the bold button disappeared. This skill turns that into a short, friendly PDF: one chapter per task they actually do, numbered steps, and a screenshot of their own admin where the same numbers show exactly what to click.

![Pages of a generated guide](docs/images/preview-pages.jpg)

Example: [Aurora-Flowers-guide.pdf](examples/aurora-flowers/Aurora-Flowers-guide.pdf), an 11-page guide for a fictional flower shop running stock WordPress.

---

## What it does

1. **Checks your setup.** Node, Chrome, the site, the login: anything missing is reported in plain words before you start.
2. **Explores the admin on its own.** It signs in with the account you give it and maps what the client can actually edit: pages and the blocks they use, custom blocks and their fields, ACF fields (sections, repeaters, flexible content), custom boxes, pages built with Elementor and their widgets, theme option pages, custom content types, header and footer. It sees only what *that role* sees, so the guide never describes a menu the client doesn't have.
3. **Reads your theme, if you have the code.** It checks what the admin can't tell: a field that the templates never use, a switch that shows a banner, a text that is hard-coded. *In a real test it caught a home-page field that did nothing at all, and pointed the client to the switch that actually controls the slider.*
4. **Takes the screenshots.** It opens each screen in an invisible Chrome window, draws numbered boxes on what to click, hides admin notices, blurs personal data, and checks every image.
5. **Writes and lays out the guide.** A clean Material Design 3 layout with the client's logo and a palette generated from their brand colour, in the client's language. The output is an A4 PDF, ready to send or print.

It never saves anything on the site: it opens editors, adds unsaved demo items to show a step, and moves on.

![An annotated screenshot](docs/images/annotated-screenshot.jpg)

## Requirements

| You need | Notes |
| --- | --- |
| [Claude Code](https://claude.com/claude-code) | Terminal, desktop app or IDE extension, running on your computer. The skill drives a browser and talks to your site, so it doesn't run in Claude.ai chat. |
| [Node.js](https://nodejs.org) 22 or newer | Used by the scripts. Nothing to `npm install`. |
| Google Chrome, or another Chromium browser | Chrome, Chromium and Edge are found automatically; for others set `CHROME_PATH` to the browser executable. |
| A WordPress site your computer can reach | Local (Local, MAMP, Docker, wp-env…), staging, or live. WordPress 6.x or newer. Tested on block themes, classic themes, ACF, custom metaboxes and Elementor. |
| An account to sign in with | Best: a **temporary account with the same role as your client**, deleted when the guide is done (see below). |
| *Optional:* the theme code | A local folder or repo. Makes the guide more precise (see step 3 above). |
| *Optional:* macOS | For the page previews Claude uses to check the layout. On Windows and Linux install `poppler` (`pdftoppm`) or open the PDF to check it. |

## Install

In Claude Code, add the marketplace and install the plugin:

```text
/plugin marketplace add flbanca/wp-client-guide
/plugin install wp-client-guide@flbanca
```

Or from your terminal:

```bash
claude plugin marketplace add flbanca/wp-client-guide
claude plugin install wp-client-guide@flbanca
```

To update later: `claude plugin marketplace update flbanca`, then `claude plugin update wp-client-guide@flbanca`. To remove it: `claude plugin uninstall wp-client-guide@flbanca`.

<details>
<summary>Manual install (without the plugin system)</summary>

Copy the skill folder into your personal skills:

```bash
git clone https://github.com/flbanca/wp-client-guide.git
mkdir -p ~/.claude/skills
cp -r wp-client-guide/plugins/wp-client-guide/skills/wp-client-guide ~/.claude/skills/
```

Restart Claude Code. To install it for one project only, copy it to `.claude/skills/` inside that project instead.
</details>

## Use

### 1. Create a temporary account for the guide

In the client's WordPress admin (staging or a local copy is best): **Users → Add User**.

- **Role:** the same as your client's (often *Editor* or *Administrator*). The screenshots will show exactly what that role sees.
- **Display name:** something neutral, like the client's first name: it appears in the admin bar on every screenshot.
- **Language** (in the user's profile): the client's language, so the screenshots show the labels they know.
- No two-factor authentication or login captcha on this account: they can't be automated.

Then save its password in a file that only you can read, in the folder where you'll work. On macOS or Linux:

```bash
umask 077
printf "Password: "; stty -echo; IFS= read -r pw; stty echo; echo
printf '%s' "$pw" > .guide-password; unset pw
```

The skill tells Claude never to read or print this file: the scripts use it directly. Don't commit it (it's in `.gitignore`).

### 2. Ask Claude

Open Claude Code in your project (ideally the one with the theme code) and ask, in your own words. For example:

> Make a guide for my client Giulia on how to update her site. The site is https://staging.example.com, use the account `guide-giulia` with the password in `.guide-password`. She keeps asking how to change the opening hours and the photos in the gallery. Her brand colour is #3f7d58 and the logo is in the theme folder. Write it in Italian.

Claude will:

1. run the setup check and tell you if anything is missing;
2. explore the admin and propose the chapters;
3. take the screenshots and look at each one;
4. write the guide, build the PDF and check its pages;
5. tell you what it covers, what it assumed and what it couldn't verify.

A guide for a typical site takes Claude about 10–20 minutes, depending mostly on how fast your site loads its admin pages.

### 3. Clean up

Delete the temporary account and the `.guide-password` file. Keep the generated `shots.mjs` and `guide.html` with your project: after the next change to the site, ask Claude to re-run them and the guide updates itself.

## Customise

- **Brand:** the client's logo and one colour. Everything else (layout, fonts, icons) stays the same for every client, so the guide reads like a proper manual.
- **Language:** whatever language you ask for. The screenshots follow the language of the account's profile.
- **Your own look:** the Material theme lives in `assets/themes/material/`. Copy it, change `guide.css`, and ask Claude to use your theme instead.

## What's inside

```text
plugins/wp-client-guide/skills/wp-client-guide/
├── SKILL.md                 how Claude runs the whole process
├── scripts/
│   ├── doctor.mjs           setup check
│   ├── inventory.mjs        explores the admin and writes inventory.md
│   ├── capture.mjs          annotated screenshots from a list of shots
│   ├── theme.mjs            Material 3 palette from the brand colour
│   ├── build-pdf.mjs        HTML → A4 PDF with page numbers
│   └── preview-pages.swift  page previews (macOS)
├── assets/                  guide template, Material theme, fonts, icons
├── references/              screenshot recipes and writing guidelines
└── examples/aurora-flowers/ a complete example
```

You can also run the scripts yourself, for example `node scripts/doctor.mjs --url https://staging.example.com --user guide-giulia --password-file .guide-password`.

## Privacy and safety

**What stays on your computer**

- Everything runs locally. The scripts connect only to your WordPress site; fonts and icons are bundled, and Chrome runs with its own background traffic (updates, sync, telemetry) switched off.
- The password stays in your file. The scripts read it directly; it never goes into a config file or a command line, and the skill tells Claude not to read it.
- The browser is driven through a private channel, not a network port, and uses a throw-away profile that is deleted at the end.

**What happens on the site**

- No content is changed or saved. "Add new" screens are never opened (WordPress creates a draft as soon as they load), autosave is switched off on every screen, and the scripts log out when they finish.
- What they do leave is tied to the temporary account: its editor preferences, and a short "currently editing" lock on the entries they open. Delete the account and they're gone.
- The password is sent only to the login form on your site's own address. On a plain `http://` address that isn't local, the scripts refuse to send it.

**What you should do**

- Use a staging or local copy when you can, and a temporary account with the client's role. Delete the account and the `.guide-password` file at the end.
- Look at the PDF before sending it: screenshots show whatever is in the admin. Real messages and customer data are blurred or cropped, but you know best what is confidential.
- The `inventory/` folder the skill creates can name real people and customers. Don't commit it.
- `shots.mjs` is code: it runs on your computer and inside the logged-in admin. Use the ones Claude writes for your site, and read any you get from someone else before running it.

Found a security problem? Please report it privately: see [SECURITY.md](SECURITY.md).

## Limitations

- Logins behind a captcha, two-factor authentication or a custom login URL can't be automated. Use an account without them, or (on a local site with WP-CLI) a login cookie: see `references/shots.md`.
- Elementor is supported (pages built with it are detected, their widgets listed, and the builder can be captured), tested on one real site so far. Other page builders (Divi, WPBakery, Bricks…) are only detected: screenshots there need more manual work.
- Tested on macOS. The scripts are written to work on Windows and Linux, but haven't been tested there yet.

Found a problem or tried it on a site it struggles with? [Open an issue](https://github.com/flbanca/wp-client-guide/issues).

## License

[MIT](LICENSE) © Francesca Labanca. Bundled fonts, icons and the colour library keep their own licenses: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Not affiliated with Google, Automattic or the WordPress Foundation.
