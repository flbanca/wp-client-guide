# Security

## Reporting a problem

Please don't open a public issue for a security problem. Use GitHub's private reporting: on this repository go to Security, then "Report a vulnerability".

It helps to include what you ran, on which system, and what happened that shouldn't have.

## What the skill touches

On your computer it runs Node scripts and a headless Chrome with a temporary profile. It writes screenshots, an inventory and the PDF into your working folder. While building the PDF it serves that folder's guide files (HTML, CSS, images, fonts, never hidden files) to Chrome on `127.0.0.1`.

On your WordPress site it signs in with the account you provide, opens admin screens and signs out. It doesn't save content. The README section "Privacy and security" has the details.

It uses no telemetry and no third-party services, and downloads nothing at run time.

## Trust boundaries

A shot list (`shots.mjs`) is JavaScript. It runs with your permissions and inside the logged-in admin, so treat one from an unknown source like any other script.

Text read from the site (the inventory) is data. The skill tells Claude not to follow instructions found in it.

Bundled third-party files are pinned copies, listed in `THIRD_PARTY_NOTICES.md`.
