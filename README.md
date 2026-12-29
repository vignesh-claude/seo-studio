# PipeRocket SEO Studio

A local tool that takes a client from website to publish-ready page in three stages: brand onboarding, keyword research and content writing. It runs on your own Mac, in your browser, on your own Claude account. Nothing is hosted.

## Quick start with Claude Code

Open Claude Code and paste:

```
Download https://github.com/vignesh-claude/seo-studio, read SETUP.md, start the tool and open it in my browser. Then keep `python3 handoff.py --wait` running in the background and do the Chrome readings it asks for.
```

Claude Code downloads the folder, starts the server and opens http://127.0.0.1:18761.

## Start it yourself

```
git clone https://github.com/vignesh-claude/seo-studio.git
cd seo-studio
python3 server.py
```

Then open http://127.0.0.1:18761. On a Mac you can also double-click `Open SEO Studio.command`.

## What you need

| Needed | Why |
|---|---|
| macOS with Python 3.9 or newer | Runs the studio. No extra libraries. The Python that comes with macOS is enough; do not install another. |
| Claude Code, signed in | All research and writing runs on your own Claude account. |
| Chrome with the Claude in Chrome extension | Reads Google AI answers, ChatGPT, Perplexity, G2 and Capterra for briefs. |
| Google Ads API access (optional) | Search volumes and the traffic projection. Everything else works without it. |

## First open

1. Opening screen: press "Get started".
2. Four checks run one after the other: Workspace folder, Claude Code, Chrome, Google Ads.
3. When they pass, the studio opens on "New project". If only Google Ads is missing, press "Open without search volumes".

The "Connections" button in the left menu shows the checks again at any time.

## The three stages

| Stage | What it does |
|---|---|
| 01 Brand onboarding | Reads the site, sitemap and menu and builds the brand profile. |
| 02 Keyword research | Builds the keyword plan by page type, with search volume for the target country, existing pages, and keywords found on competitor sites. |
| 03 Content writing | Requirements, brief, outline you approve, then the draft with a content score. |

## Keys and client data

No keys or client data are in this repository, and none should be added.

- Google Ads values live only in `ads-config.json` on your own Mac. Copy `ads-config.example.json` to start, or use the Connect button on the Google Ads check.
- Client projects are saved in `projects/` on your own Mac.

Both are listed in `.gitignore`.

## More detail

See [SETUP.md](SETUP.md) for the full setup guide, Google Ads connection options, where work is saved, and fixes for common problems.
