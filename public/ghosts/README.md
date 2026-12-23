# Sample recordings

Scoring is locked at run version 4. Recordings made with earlier versions are rejected.

The three sample JSON files are empty collection templates, not invented player
recordings. Record them yourself before shipping the demo:

1. On Attract, press Shift+P and record a pro run.
2. Save it with a name beginning `Sample pro ghost` (for example `Sample pro ghost 1`).
3. Export all ghosts from the staff screen.
4. Put the matching Run object in the `pros` array of its sample file and remove
   `recordingRequired`. Keep `version: 1` and `fans: []`.

Files use the same collection format as staff Export/Import. Startup loads each
sample file and merges it without duplicates. Empty templates add no rivals.
Only developer-recorded samples should be labelled samples; do not imply that
they were recorded by a competitive player.
