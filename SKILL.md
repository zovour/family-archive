---
name: family-archive
description: Research a family tree, assess uncertain relationships, curate historical photos and citations, and build or update a private, mobile-friendly genealogy website with an interactive family tree, timeline, migration map, and encrypted offline HTML. Use for genealogy and family archive projects, including optional Vercel publishing.
---

# Family Archive

Work from the user's question. For a lookup or evidence review, research and report the findings. For a website, create a working project and test it. Preserve existing projects, family preferences, prior permissions, and unresolved questions across updates.

## Start with the people

- Read the supplied records, existing notes, tree and project files before asking for information. Identify the starting person and a known relationship. If necessary, ask for names plus one distinguishing fact such as a town, school or approximate year. A single profile is enough to begin.
- Read [research.md](references/research.md) for family history, photos, source conflicts and the research log. Use a signed-in service such as Ancestry when requested and available. Public records and family material also work. Keep research, changes to a third-party tree and publication separate. Only perform the changes the user authorizes.
- Preserve the difference between documented facts, family accounts, plausible matches and open hypotheses. Record each relationship with its own evidence. Keep conflicting dates and uncertain identities visible. Never silently merge candidates.

## Build a private project

The CLI uses Node.js 22 or newer. Resolve `scripts/archive.mjs` relative to this skill. Use absolute paths if running from another directory. Choose a new, local project directory outside the skill and outside a public repository. Reuse it on later requests.

1. Run `node scripts/archive.mjs init PROJECT` once. This creates a blank dataset, media folder, random password and separate server key. For a walkthrough, initialize a separate project with `--demo`. Never mix the fictional sample into real records.
2. Read [data.md](references/data.md). Edit `PROJECT/.private/archive.json` and place approved copies of images in `PROJECT/.private/media/`. Consult `assets/demo.json` for worked examples. Keep unpublished leads in separate local notes. Every field of the JSON is available after unlock.
3. Run `node scripts/archive.mjs check PROJECT` and fix unresolved references. Run `node scripts/archive.mjs build PROJECT`. This builds and verifies an encrypted standalone HTML file plus a separate server release. Use the generated theme or customize a private copy of the template if requested.
4. Open the HTML in a browser on desktop and at a narrow phone width when available. Test unlock and relock, the focal family and a known connection, story photos, evidence links, year dots and a journey. Verify a hypothesis is labeled and cannot create a confirmed path. Check long names, missing dates and requests without photos. See [publishing.md](references/publishing.md) for tests and hosting.
5. Give the user the file or authorized live link, a few discoveries with citations, what remains uncertain and how to reopen the project. Tell them where the local password was saved. Keep keys, passwords, signed-in URLs and proofs out of chat, public repos and logs.

For an authorized deployment, follow [publishing.md](references/publishing.md). Use the user's own project and credentials. Only the seven files in the new release belong on Vercel. If hosting is unavailable, deliver the verified offline file and explain the remaining dependency.

For future research, work from the existing project. Review the last search, investigate a specific gap, cite the new material, update all dependent profiles and stories, rebuild, then verify. Keep a brief local change log with the next promising record to seek.
