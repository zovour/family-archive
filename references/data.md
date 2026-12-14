# Archive data

The editor is the JSON file in the project. See [the fictional example](../assets/demo.json). Keep the top-level arrays even when empty. Use plain text, integer years, short stable IDs beginning with a lowercase letter and containing only lowercase letters, digits and hyphens. A person's ID survives name changes. References point to source IDs. Keep the working dataset, research scans and notes local.

## Smallest working example

```json
{
  "title": "Our Family Archive",
  "subtitle": "The first notebook",
  "root": "ada",
  "people": [{"id":"ada","name":"Ada","refs":["conversation"]}],
  "sources": [{"id":"conversation","title":"Family conversation","detail":"The starting name supplied by the family."}],
  "ties": [], "stories": [], "media": [], "journeys": [], "context": [], "questions": []
}
```

## Fields

- **people** require `id`, `name`, `refs`. Optional fields are `alias`, `branch`, `bio`, `portrait` (media ID), `born`, `died`, `living` and `lastSeen`. Use `living: true` only for someone known to be living. A missing death year alone is inconclusive. With a known birth year, the time machine counts through death, the current year for explicitly living people or the last supported year. With no end evidence it shows just the birth year. For disputed years omit uncertain numbers and describe the range and reasons in the biography. The timeline treats birth and death years as inclusive and ages as calendar differences.
- **sources** require `id`, `title` and at least one of `detail` or an HTTPS `url`. Prefer both. Record repository, collection, date, volume, page, image or line numbers and who supplied the information. A family interview can be a source without a link. Never include temporary login links.
- **ties** require `from`, `to`, `kind`, `status`, `refs`. Add `note` for evidence and uncertainty. A `parent` tie runs from parent to child. A `partner` tie works in both directions. Add one tie per pair and kind. Shared parents produce sibling links. A spouse is never automatically a parent. For adoption, guardianship and stepfamilies explain the relationship explicitly and preserve distinctions in notes or extend the model when needed. Do not infer a biological relationship from household membership.
- **stories** require `id`, `title`, `year`, `people` (person IDs), `text`, `status`, `refs`. Optional `place` and `media` (array of media IDs). Use separate entries for different events in a year. Use the date of the surviving report and explain it when the event date is unknown.
- **media** require `id`, `file`, `caption`, `refs`. Use JPEG, PNG or WebP copies in the media directory with simple filenames such as `school-1936.webp`. Keep originals elsewhere. Remove location metadata and private marginal notes from sharing copies as appropriate. Mention the creator, rights, publication year and uncertain identifications. The gallery follows story media. A profile can also specify a portrait.
- **journeys** require `id`, `name` and ordered `stops`. Each stop needs `year`, `place`, `lat`, `lon` (decimal numbers), `people`, `kind`, `note`, `refs` and optionally a `story` ID. Use approximate public town coordinates. Label visits, censuses, workplaces and travel separately. Explain gaps or generational changes. Multiple stops in the same year are allowed.
- **context** entries contain `year`, `text` and an HTTPS `url`. Verify the event with a reliable source. The timeline shows the latest context up to the selected year with its actual date.
- **questions** contain `title`, `people`, `refs` and `next`. Describe the next record that would resolve the question. A question may reference a single established relative while an alleged parent remains unidentified.

Use the status values `documented`, `reported`, `probable`, `unverified`. Only documented and reported relationships are included in the connection finder. All four appear in Research. If multiple claims in a story have different support, qualify each in the prose or split the story.

## Updating

Keep source IDs stable and cite a source once per claim. Check raw images against names and dates in the index. If new evidence disproves a tie, remove the edge and document the rejected lead in research notes. Check related biographies, timelines, journeys, photo captions and linked stories before rebuilding.
