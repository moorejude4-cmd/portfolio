# Jude Moore · Portfolio

Built with Jekyll, which GitHub Pages runs automatically. No build step on your side:
commit a change and the live site updates in about a minute.

## Add a project
1. Copy any file in `_work/` (for example `_work/archive.html`) to a new name, like `_work/new-project.html`.
2. Edit the front matter at the top: `title`, `slug` (same as the file name), `entry` and `order`
   (next number), `collection_id`, `themes`, `summary`, `short`, `cover`, and `related` links.
3. Replace the page content below the front matter. Images go in `assets/media/<project>/`.
4. The project appears automatically on the front page Index, the Index page, its collection,
   theme index, and previous/next links. Set `featured: true` to show it in Selected work.

## Publish an essay
Copy `_essays/_TEMPLATE.md` to `_essays/<slug>.md` and write. If the slug matches a title in
`_data/essays_planned.yml`, the Writing page switches it from "Coming soon" to a link.

## Collections and themes
Edit `_data/collections.yml` and `_data/themes.yml`.

## Do not move
`kcfoj-polish_0635.js` is loaded by the live kcjung.org site from this exact address.
