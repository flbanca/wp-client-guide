# Security

## Reporting a problem

Please don't open a public issue for a security problem. Use GitHub's private reporting instead: on this repository go to **Security → Report a vulnerability**. You'll get an answer as soon as possible.

Useful to include: what you ran, on which system, and what happened that shouldn't have.

## What the skill touches

- **Your computer:** it runs Node scripts and a headless Chrome with a temporary profile, writes screenshots, an inventory and the PDF into your working folder, and briefly serves that folder's guide files (HTML, CSS, images, fonts; never hidden files) to Chrome on `127.0.0.1` while building the PDF.
- **Your WordPress site:** it signs in with the account you provide, opens admin screens, and signs out. It doesn't save content. See "Privacy and safety" in the README for the details.
- **Nothing else:** no telemetry, no third-party services, no downloads at run time.

## Trust boundaries worth knowing

- A shot list (`shots.mjs`) is JavaScript: it runs with your permissions and inside the logged-in admin. Treat one from an unknown source like any other script.
- Text read from the site (the inventory) is data. The skill tells Claude not to follow instructions found in it.
- Bundled third-party files are pinned copies; see `THIRD_PARTY_NOTICES.md`.
