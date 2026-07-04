# Contributing

Getting started guide for collaborators. Assumes macOS or Windows, starting from zero.

## 1. Accept the invite

Check your email for a GitHub invite to **rdjerrouf-org/marketplace-pwa-platform**,
or visit https://github.com/rdjerrouf-org/marketplace-pwa-platform and accept the banner.
No GitHub account yet? Create one at github.com first, then send your username to the owner.

## 2. Install the tools (one-time)

- **Git** — https://git-scm.com/downloads (Windows). On Mac, typing `git` in Terminal prompts the install.
- **VS Code** — https://code.visualstudio.com
- **Node.js** (LTS) — https://nodejs.org

## 3. Sign in to GitHub inside VS Code

Open VS Code → **Accounts** icon (bottom-left) → **Sign in with GitHub**.
This lets you clone and push without managing tokens manually.

## 4. Clone the repo

In VS Code: `Cmd/Ctrl + Shift + P` → **Git: Clone** → paste:

```
https://github.com/rdjerrouf-org/marketplace-pwa-platform.git
```

Pick a folder, then **Open** when prompted.

## 5. Install dependencies & run the app

Open the VS Code terminal (`` Ctrl + ` ``):

```bash
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:3000).

> Some features need a `.env.local` file with keys. For pure design work you may not
> need it, but if the app errors on startup, that's why — ask the owner.

## 6. Workflow — read this

`main` is protected: **you cannot push to it directly.** Every change goes through a
branch and a pull request.

```bash
git checkout -b design/homepage-header    # 1. new branch, descriptive name
# ...make your changes...
git add -A
git commit -m "Update homepage header styling"   # 2. commit
git push -u origin design/homepage-header         # 3. push the branch
```

The terminal prints a link → open it → **Create Pull Request**. The owner is notified,
reviews, and merges. Nothing reaches `main` without owner approval.

Starting your next task, always branch from fresh `main`:

```bash
git checkout main
git pull
git checkout -b design/next-thing
```

## For the owner

When a PR arrives: open it → **Files changed** tab → review → **Approve** → **Merge**.
