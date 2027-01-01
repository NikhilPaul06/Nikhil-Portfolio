# Nikhil Paul: portfolio

My path from construction work into cloud and IT support, and the projects I have built on the way.

**Live site:** https://nickit.art

## What it uses

| Part | Tool |
|---|---|
| Website | HTML, CSS and JavaScript, with no framework |
| Hosting | Azure Static Web Apps (Free plan) |
| Deployment | GitHub Actions |
| Domain | `nickit.art`, with DNS at Namecheap |
| HTTPS | Free certificate managed by Azure |

## How a change goes live

```mermaid
flowchart LR
    A[Push a branch] --> B[Open a pull request]
    B --> C[GitHub Actions deploys a preview]
    C --> D[Review the changes]
    D --> E[Merge to main]
    E --> F[GitHub Actions updates the live site]
```

The `main` branch is protected, so every change needs a pull request.

## DNS records

| Type | Host | Purpose |
|---|---|---|
| TXT | `@` | Proves to Azure that I own the domain |
| ALIAS | `@` | Sends `nickit.art` to the Azure site |
| CNAME | `www` | Sends `www.nickit.art` to the Azure site |

A CNAME cannot be used on the root of a domain next to other records, so the root uses an ALIAS record.

## Problems I ran into

- **Lines deleted by mistake.** Two lines that load the font and the stylesheet were removed from `index.html` while I was editing. A check before the commit caught it, and I brought the file back with `git restore`.
- **A broken link that passed the automated check.** In a practice review, one character was missing from my LinkedIn address. The deployment check was green because it does not test links. I found it by reading the changes, and asked for a fix before merging.

## Run it on your computer

1. Clone the repository: `git clone https://github.com/NikhilPaul06/Nikhil-Portfolio.git`
2. Open the folder in VS Code.
3. Right-click `index.html` and choose **Open with Live Server** (a free VS Code extension).

## Files

| File | What it does |
|---|---|
| `index.html` | Home |
| `about.html` | My journey and skills |
| `work.html` | My projects |
| `style.css` | Colours, layout and mobile view |
| `app.js` | The year buttons and what the avatar says |
| `about.js` | Makes the head look at the cursor and blink, and opens the journey around it |
| `slide.js` | Picks the direction when one page slides to the next |
| `assets/` | Images, icon and font |
| `.github/workflows/` | The deployment steps |

## Who did what

I set up the repository, branch protection, Azure hosting, deployment and domain. The page design and code, and this README, were written with help from Claude, an AI assistant.
