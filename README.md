# Family Archive

Turn a few names, a photograph or a family story into a private, interactive family history with [Codex](https://developers.openai.com/codex/skills/). Start with one person. Add sources, test a possible connection and follow a branch across time and place.

**[Install](#install) · [Try the demo](#try-the-demo) · [Research guide](references/research.md) · [Data format](references/data.md) · [Optional hosting](references/publishing.md)**

![The fictional Bell and Reed family archive with a story about a pressed leaf and an illustrated oak](preview.png)

## Install

Give Codex the repository URL or attach the skill ZIP, then paste this prompt.

> Install the family-archive skill from the link or ZIP I provided in my personal skills directory. Check for Node.js 22 or newer, then build the fictional demo in a new local folder. Tell me where to open it and find its password.

For a manual install, use **Code → Download ZIP** on GitHub or use the ZIP you received. Extract it and place the folder containing `SKILL.md` at `~/.agents/skills/family-archive/`.

Alternatively, copy the HTTPS clone URL from **Code** and run these commands on macOS or Linux. Paste the URL when prompted.

```sh
printf 'HTTPS clone URL > '
read -r repo_url
mkdir -p "$HOME/.agents/skills"
git clone -- "$repo_url" "$HOME/.agents/skills/family-archive"
```

Check that `SKILL.md` is directly inside the `family-archive` folder. Open a new Codex session. Restart Codex if the skill does not appear.

## Try the demo

The fictional Bell and Reed archive works offline with Node.js 22+ and a modern browser. No account or hosting is needed to run these commands.

```sh
cli="$HOME/.agents/skills/family-archive/scripts/archive.mjs"
node "$cli" init "$HOME/family-demo" --demo
node "$cli" build "$HOME/family-demo"
```

Open `family-demo/family-archive.html` in your browser. Find its unique password in `family-demo/.private/password.txt` in your home directory. The folder beginning with a dot may be hidden.

- In **Tree**, connect Kit to Rose. Then try Tom and see why an unverified link stays out of the path.
- In **Timeline**, select the 1968 dot. Open the story about the pressed leaf and enlarge the illustration.
- In **Journeys**, play the route to Bristol. Visit **Research** to see which questions remain open.

## Start your own archive

Ask Codex in a fresh conversation. Replace the example with your own information.

> Use $family-archive to start a new private archive for my family. My grandmother grew up in Bristol around 1940. Ask for the details you need to distinguish her from people with similar names. Keep our recollections separate from documented facts. Build a local copy first.

Return to the same private project as you learn more.

> Use $family-archive to add this yearbook scan to my existing archive. Check the caption and classmates, cite the page, write a short story and show me which details are still uncertain.

The [skill](SKILL.md) guides research across family interviews, records, yearbooks and archives. Access to subscription collections depends on your own account. The builder reads a local [JSON file](references/data.md). To start by hand, run `init` without `--demo` in a new folder, add at least one person and source, then run `check` and `build`.

## Keep family files private

Create your project **outside this repository**. Keep its source data, original images, notes and keys backed up privately. Never post family records or passwords in GitHub issues. Everyone with the unlocked archive can see all the included data and save copies.

Each build creates an encrypted standalone HTML file and a separate server release. Share passwords separately. For a phone-friendly link, follow the [Vercel guide](references/publishing.md) with your own account, server key and private Blob store. Only upload the generated release. The hosted gate limits failed attempts. An offline copy can be tried without that limit.

## Credits

The oak illustration comes from J. G. Strutt’s [*Sylva Britannica*](https://publicdomainreview.org/collection/sylva-britannica/). Coastlines use [Natural Earth](https://www.naturalearthdata.com/about/) data via [World Atlas](https://github.com/topojson/world-atlas). The demo family, records and stories are fictional.
