# SEO Studio: setting up on a new Mac

SEO Studio runs on your own Mac, in your browser, on your own Claude account. Nothing is hosted.

## Before you start

| # | Needed | Why | How to get it |
|---|---|---|---|
| 1 | Python 3.9 or newer | Runs the studio. No extra libraries. The Python that comes with macOS is enough; nothing to install. | Already on the Mac |
| 2 | Claude Code, signed in | All research and writing runs through the `claude` command on your account. | Install Claude Code, run `claude` once in Terminal, sign in. |
| 3 | Claude in Chrome extension, connected to Claude Code | Reads Google AI Overview, ChatGPT, Perplexity, G2 and Capterra. | Install the extension, then in Claude Code ask "open google.com in Chrome". |
| 4 | Signed in to ChatGPT and Perplexity in that Chrome | Their answers are read from your own account. | Sign in once in Chrome. |
| 5 | Google Ads API access (optional) | Search volumes in keyword research and content requirements. | See "Google Ads" below. |

Without 5, everything works except search volumes. Without 3 and 4, outlines are built without AI answers and review-site data.

## Start

Unzip the folder anywhere, then double-click `Open SEO Studio.command`. Or run `python3 server.py` in the folder and open http://127.0.0.1:18761/.

If macOS blocks the file the first time, right-click it and choose Open.

## What you see on first open

1. **Opening screen.** Press the button to begin.
2. **Four checks, one after the other:**
   1. Workspace folder: shows the full path where projects are saved, with "Change folder" if you want another place.
   2. Claude Code: installed, signed in and answering.
   3. Chrome: the Claude in Chrome extension is linked and Chrome is open.
   4. Google Ads: connected or not. If not, the screen says what is missing and offers to connect.
3. **Launch.** When the checks pass, the studio opens on "New project".

A pass is remembered for 7 days. Inside the studio, the "Connections" button at the bottom of the left menu runs the checks again at any time.

The same checks run from Terminal with:

    python3 preflight.py

## For the Claude Code chat that starts this tool

Some steps in content writing need pages only a real browser shows: Google AI Overview, ChatGPT, Perplexity, G2 and Capterra. The studio pauses on those steps and waits for the Claude Code chat to read them with the Claude in Chrome extension. The studio cannot message the chat, so the chat has to watch for it:

1. Right after starting the studio, run `python3 handoff.py --wait` in the background. It exits when the studio asks for a reading and prints exactly what to read and how to hand it back.
2. Do the reading in the person's Chrome, then run the `submit` (or `skip`) command it printed.
3. Start `python3 handoff.py --wait` in the background again for the next request.

If no chat is watching, the studio shows a "Waiting for your Claude chat" bar with a prompt to paste into the chat and a Skip button. Without a reading it carries on by itself after a few minutes (AI answers: 7 min, reviews: 20 min).

## Google Ads

Search volumes need five values: developer token, client ID, client secret, refresh token and customer ID. Each person uses their own; they are never included in the zip.

Three ways to connect, easiest first:

- **Let the studio find them.** On the Google Ads check, press Connect. The studio looks on this Mac only (the studio folder, `google-ads.yaml` in your home folder, Downloads and Desktop, and `GOOGLE_ADS_*` settings) and uses what it finds.
- **Sign in with Google.** If the client ID and client secret are found but the refresh token is not, enter the Gmail that owns the Google Ads API access and press "Sign in with Google". You approve the access yourself in the browser.
- **Fill the file by hand.** Copy `ads-config.example.json` to `ads-config.json` in this folder and fill the five values.

Values are saved only in `ads-config.json` on your Mac. They are never shown on the page and are sent only to Google. Do not paste them into a chat.

## The three stages

| Stage | What it does | Rough time |
|---|---|---|
| 01 Brand onboarding | Reads the site, sitemap and menu; builds the brand profile (products, competitors, industries, company types). | A few minutes |
| 02 Keyword research | Builds the keyword plan by page type, with search volume for the target country and a check of which pages already exist. | 4 to 6 minutes |
| 03 Content writing | Requirements, brief, outline (you approve it), then the draft with a content score. | Longest stage |

Keyword research also reads the sitemaps of up to 12 chosen competitors. Buyer keywords found there that are searched in your target country are added to the plan with a "Competitor research" tag. Keywords for other countries, service-company searches (for a software brand) and rewordings of a keyword already in the plan are left out. The "Competitor coverage" tab shows what each competitor publishes.

"Re-run keyword research" on the keyword screen builds a new plan and keeps the previous one.

Keep the Mac awake and the studio running while a research, brief or draft job is in progress.

## Where your work is saved

By default everything stays inside this folder, in `projects/`. You can change the folder on the first check; the choice is saved in `studio-config.json`. Each onboarded client gets one folder named after the site and country:

```
projects/
  greythr-india/
    project.json      everything the studio knows (the studio reads only this)
    brand.md          brand profile, readable copy
    keywords.csv      keyword plan, readable copy
    pages/
      best-okr-software/
        brief.json    what the research found
        outline.md    approved outline
        draft.md      the article
        research/     AI answers, top pages, reviews
```

To hand a client to a colleague, copy that one folder into their projects folder.

## When sharing the tool

Zip the folder and leave these out. They hold keys, client data or local history:

- `ads-config.json`, `.env`, `studio-config.json`
- `projects/` contents, `test-archive/`, `backup-before-neutral/`
- `usage-log.jsonl`, `.preflight.json`, `studio.log`, `chrome-browser.txt`
- `node_modules/`, `__pycache__/`

## If something fails

| What you see | What to do |
|---|---|
| Claude Code check fails, even though your Claude chat works | The chat has its own sign-in. The tool uses the one saved for the `claude` command. Open Terminal, run `claude`, type `/login`, sign in, then press Check again. |
| A content step sits on "Waiting for your Claude chat" | Press Copy prompt on the bar and paste it into your Claude Code chat, or press Skip this step. |
| Chrome check fails | Open Chrome, make sure the Claude extension is installed and signed in, then press Check again. |
| "No Claude Code chat has been active in the last hour" | Open Claude Code and say hello in any chat, then press Check again. The studio hands Chrome reading to a Claude Code chat when it builds a brief. |
| Google Ads "not connected" | Use the Connect button, or fill `ads-config.json`. The studio still works without volumes. |
| Page will not open | Start the studio again with `Open SEO Studio.command`; only one copy can run at a time. |
| A site asks "verify you are human" | The studio skips that site and reports it. It never solves these checks. |
