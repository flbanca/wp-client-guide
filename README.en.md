# WordPress Client Guide

A Claude Code skill that prepares the user manual of a site for your clients: a PDF with screenshots of their WordPress admin and a number on every spot to click.

[Versione italiana](README.md)

After a site is handed over, the same questions come in: how do I change the opening hours, where is the footer, how do I add a photo to the gallery. This skill writes the answers in a guide made on that client's site, with their pages and their fields.

![A few pages of a generated guide](docs/images/preview-pages.jpg)

A complete example is in [examples/aurora-flowers](examples/aurora-flowers/Aurora-Flowers-guide.pdf): the guide for a made-up flower shop on a freshly installed WordPress. The Italian version of the same example is in [examples/fiori-aurora](examples/fiori-aurora/Guida-Fiori-Aurora.pdf).

I tried it on four sites: a block theme with custom blocks, a classic theme with ACF, a site with Elementor and WPML, and the stock WordPress used for the example.

## In short

1. Install the skill in Claude Code with the two commands in the [Install](#install) section.
2. Create a temporary account on the site and save its password in a file called `.guide-password`, in the project folder.
3. Open Claude Code in that folder and ask for the guide, giving the site address and the account name.

The PDF is written to the same folder. Each step is explained further down.

## How it works

1. It checks that Node and Chrome are there, that the site answers and that the login works. If something is missing it says so before starting.
2. It signs in with the account you give it and looks at what that role can edit: pages, blocks, ACF fields, custom boxes, Elementor widgets, content types, option pages, header and footer. An editor has no Appearance menu, so their guide has no chapter about it.
3. If the theme code is in the project, it reads it to find out what the fields do. In one test it found a field on the home page that the theme no longer used. The slider depended on a switch in each project, and that switch is what ended up in the guide.
4. It takes the screenshots with a windowless Chrome, puts a number on every spot to click, hides admin notices and blurs personal data.
5. It writes the guide in the client's language and lays it out on A4, with their logo and a palette derived from the brand colour. One chapter explains how to undo a wrong change, with only the ways back that exist on that site: revisions, the trash, and what can't be recovered.

It doesn't save content on the site while it works.

![A screenshot with numbered spots](docs/images/annotated-screenshot.jpg)

## Requirements

| What | Notes |
| --- | --- |
| [Claude Code](https://claude.com/claude-code) | On your computer: terminal, desktop app or editor extension. If you don't have it yet, you can download it from that page; it needs a Claude account. It doesn't work in the Claude.ai chat, because the skill has to open a browser and reach your site. |
| [Node.js](https://nodejs.org) 22 or later | Used by the scripts. Download it from the site and install it like any other program. Nothing to install with npm. |
| Chrome, Chromium or Edge | Found automatically. For another Chromium browser set `CHROME_PATH`. |
| A WordPress site your computer can reach | Local, staging or live. WordPress 6 or later. |
| An account to sign in with | Preferably a temporary one, with the same role as the client. |
| The theme code (optional) | Needed for step 3 above. |
| macOS (optional) | For the previews Claude uses to check the layout. On Windows and Linux you can install `poppler`, or open the PDF. |

## Install

In Claude Code:

```text
/plugin marketplace add flbanca/wp-client-guide
/plugin install wp-client-guide@flbanca
```

From the terminal the commands are the same, with `claude` in front:

```bash
claude plugin marketplace add flbanca/wp-client-guide
claude plugin install wp-client-guide@flbanca
```

To update, run `claude plugin marketplace update flbanca` and then `claude plugin update wp-client-guide@flbanca`. To remove it, `claude plugin uninstall wp-client-guide@flbanca`.

<details>
<summary>Manual install</summary>

```bash
git clone https://github.com/flbanca/wp-client-guide.git
mkdir -p ~/.claude/skills
cp -r wp-client-guide/plugins/wp-client-guide/skills/wp-client-guide ~/.claude/skills/
```

Then restart Claude Code. To use it in one project only, copy the folder to `.claude/skills/` inside the project.
</details>

## Use

### 1. Create a temporary account

In the WordPress admin go to Users → Add User. Do it on a staging or local copy if you can.

- Give it the same role as the client, usually Editor or Administrator. The screenshots show what that role sees.
- As display name pick the client's first name or a neutral word. It shows in the top bar of every screenshot.
- In the profile set the client's language, so the admin labels are the ones they know.
- Don't enable two-factor authentication and don't use a login with a captcha: the script can't get past them.

Then save the password in a file called `.guide-password`, in the folder where you'll work. The easiest way is to create it with your editor: one line with the password, nothing else.

If you'd like the password to stay off the screen and the file to be readable only by you, use the terminal. On macOS and Linux:

```bash
umask 077
printf "Password: "; stty -echo; IFS= read -r pw; stty echo; echo
printf '%s' "$pw" > .guide-password; unset pw
```

On Windows, in PowerShell:

```powershell
$pw = Read-Host "Password" -AsSecureString
[IO.File]::WriteAllText("$PWD\.guide-password", [Net.NetworkCredential]::new("", $pw).Password)
```

The scripts read the file themselves, and the skill tells Claude not to open it. Keep it out of the repository: it's already in `.gitignore`.

### 2. Ask Claude for the guide

Open Claude Code in the project folder, the one with the theme code if possible, and write the request in your own words. For example:

> Make a guide for my client Giulia on how to update her site. The site is https://staging.example.com, use the account `guide-giulia` with the password in `.guide-password`. She keeps asking how to change the opening hours and the gallery photos. Her brand colour is #3f7d58 and the logo is in the theme folder. Write it in English.

Claude runs the setup check, explores the admin and proposes the chapters. Then it takes the screenshots and looks at each one, writes the guide, builds the PDF and checks its pages. At the end it tells you what it assumed and what it couldn't verify.

A simple site takes 10 to 20 minutes. On a slow admin with many content types, the exploration alone can take about ten.

### 3. When you're done

Before sending the guide, have it tried: ask the client to make one or two changes following only the PDF, with no help, and note where they stop. The steps that seem obvious to whoever built the site are often the missing ones. With those notes Claude can fix the guide in a few minutes.

Delete the temporary account and the `.guide-password` file. Keep `shots.mjs` and `guide.html` in the project: when the site changes you can ask Claude to redo the screenshots and update the guide.

## Customising

The guide takes the logo and one colour from the client. Layout, fonts and icons stay the same for everyone, in Material Design 3 style.

The language is the one you ask for. The screenshots follow the language set in the account's profile.

The visual theme is in `assets/themes/material/`. If you want your own, copy the folder, edit `guide.css` and tell Claude to use that one.

## What's in the repository

```text
plugins/wp-client-guide/skills/wp-client-guide/
├── SKILL.md                 the instructions Claude follows
├── scripts/
│   ├── doctor.mjs           setup check
│   ├── inventory.mjs        explores the admin and writes inventory.md
│   ├── capture.mjs          screenshots with numbered spots
│   ├── theme.mjs            palette from the brand colour
│   ├── build-pdf.mjs        HTML to A4 PDF
│   └── preview-pages.swift  page previews (macOS)
├── assets/                  guide template, theme, fonts, icons
├── references/              screenshot recipes and writing rules
└── examples/                the examples
```

You can also run the scripts by hand. For example:

```bash
node scripts/doctor.mjs --url https://staging.example.com --user guide-giulia --password-file .guide-password
```

## Privacy and security

### On your computer

The scripts connect only to your WordPress site. Fonts and icons are in the repository, and Chrome starts with updates, sync and telemetry switched off.

The password stays in the file. It isn't written to config files or passed on command lines.

Chrome is driven through a private channel and uses a temporary profile, deleted when the work is done.

### On the site

Content isn't modified. "Add new" screens aren't opened, because WordPress creates a draft as soon as they load. Autosave is switched off on every screen, and the script logs out at the end.

Two traces remain, both tied to the temporary account: its editor preferences and, for a few minutes, the "currently editing" lock on the entries it opened. They go away when you delete the account.

The password is sent only to the login form on the site's own address. If the site is on `http://` and isn't local, the script refuses to send it.

### What's left to you

- Look at the PDF before sending it. Screenshots show what's in the admin: messages and customer data are blurred, but you're the one who knows what is confidential.
- Keep the `inventory/` folder the skill creates out of the repository. It can contain people's names.
- `shots.mjs` is code that runs on your computer and inside the logged-in admin. If someone sends you one, read it before running it.

To report a security problem privately, see [SECURITY.md](SECURITY.md).

## Limits

- Logins with a captcha, two-factor authentication or a custom login address can't be automated. You need an account that doesn't use them. On a local site with WP-CLI you can use a login cookie, as explained in `references/shots.md`.
- Elementor is supported and has been tried on one site. Divi, WPBakery, Bricks and other page builders are recognised, but their screenshots have to be set up by hand.
- It has been tried on macOS. It should work on Windows and Linux, but I haven't checked yet.

If you try it on a site where it struggles, [open an issue](https://github.com/flbanca/wp-client-guide/issues).

## License

[MIT](LICENSE), Francesca Labanca. Fonts, icons and the colour library have their own licenses, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

This project is not connected to Google, Automattic or the WordPress Foundation.
