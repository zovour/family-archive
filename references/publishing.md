# Testing, sharing and Vercel

## Local delivery

Run from the installed skill folder with an absolute project path. For a local demo, no accounts or npm packages are required.

```sh
node scripts/archive.mjs check "$PROJECT"
node scripts/archive.mjs build "$PROJECT"
node scripts/archive.mjs verify "$PROJECT"
```

Open `family-archive.html` locally in a modern browser. If a phone's file preview does not run JavaScript, use the hosted version in its browser. Share the password through a separate private channel. Store a protected backup of the project. The password in `.private/password.txt` and the 64-character hex server key in `.private/server-key.txt` must stay outside published files. Refresh, Lock or thirty minutes of inactivity relocks the page.

The offline file contains encrypted data. Anyone with a copy can try passwords offline or keep an unlocked copy. Changing a password cannot recall it. The online gate adds a server layer, a separate proof and an attempt limit. Authorized readers can still copy the contents. For per-person revocation use an identity-based system.

## Authorized hosting

1. Check the intended project and account. Create or select a dedicated Vercel project using the Other preset. Connect a dedicated [private Blob store](https://vercel.com/docs/vercel-blob/security) providing `BLOB_READ_WRITE_TOKEN`. Set `ARCHIVE_SERVER_KEY` as a sensitive production variable from the project's server-key file. Use a secure input channel. Never print the key, send it in chat or store it in source. The shared password stays local. Use separate keys and invented data for previews.
2. Use the release ID and file list in `.private/release.json`. Deploy **only** the seven generated files under `releases/ID/` with paths preserved. This directory contains the login shell, hashed unlock script, icon, sealed server function, package files and Vercel configuration. No build step is required. For a connector, upload that exact list. With a linked CLI, deploy the release root to the approved project. Keep CLI metadata outside the release or use a clean staging copy. Never publish the project root, standalone HTML, this skill repo as a live family site, or private source material.
3. The gate targets Vercel's [request headers](https://vercel.com/docs/headers/request-headers) and private Blob storage. A deployment without required configuration will not unlock. It reserves up to five attempts per IP in five minutes and refunds successful attempts. The store holds keyed network counters and timestamps. Costs and retention depend on the hosting account. If archive size approaches the [function response limit](https://vercel.com/docs/functions/limitations), optimize sharing copies or split the collection before deploying.
4. Once the production alias resolves, run the following with the verified HTTPS origin, without a trailing slash. The check compares the public files first and sends one invalid and one valid proof to that origin. Do this only for the user's authorized site. Never paste passwords into command arguments. Do not repeat the online test in a loop.

```sh
node scripts/archive.mjs verify "$PROJECT" https://example.vercel.app
```

Check mobile and desktop unlock, relock, story navigation, tree links, map controls and evidence afterward. Investigate a 503 by checking environment bindings and the private store. On a 429 wait for the retry interval. If hosting is blocked, preserve the verified local export. For a password change, replace the private file with a fresh long random value, rebuild, redeploy and retire obsolete deployments as appropriate. A new build has fresh salts even if no data changed.

## Maintainer tests

```sh
node --test scripts/model.test.mjs
npm ci --prefix assets/server --ignore-scripts
node scripts/gate-test.mjs
```

The server tests use a temporary fictional build, a simulated clock and an in-memory store. No production attempt budget is used. Test live infrastructure separately after deployment.
