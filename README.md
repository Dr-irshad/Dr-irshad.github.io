# Dr. Irshad Ibrahim — academic homepage

Static site for GitHub Pages at [dr-irshad.github.io](https://dr-irshad.github.io/). The layout follows a typical researcher homepage: sticky navigation, a portrait and news column, then biography, education, research, project cards, service, and contact.

## Preview locally

The project cards are loaded from `data/publications.json`. Opening `index.html` as a file blocks that fetch. Use a local server from this folder:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

## What to edit

| Change | File |
| --- | --- |
| Biography, education, appointments, news, contact | `index.html` |
| Project and publication cards | `data/publications.json` |
| Colors, type, layout | `css/style.css` |
| Abstract modal, filters, smooth scroll, visitor counter | `js/main.js` |
| Portrait | `assets/profile.jpg` |
| Card thumbnails | `assets/papers/` |

`assets/profile.jpg` is the portrait used in the header. Replace that file, keeping the same name, if you want a newer photograph. A 4:5 crop looks best.

Thumbnails are simple drawings. Point a card's `image` field at a PNG or JPG in `assets/papers/` when you have a real teaser, for example `assets/papers/nephroscan.jpg`.

### Adding a card

Add an object to the `items` array in `data/publications.json`:

```json
{
  "id": "short-id",
  "kind": "project",
  "title": "Title",
  "authors": ["Irshad Ibrahim", "Collaborator Name"],
  "venue": "Open-source project",
  "status": "Medical imaging",
  "year": "2026",
  "summary": "Two lines shown on the card.",
  "abstract": "Full text shown in the abstract dialog.",
  "image": "assets/papers/placeholder.svg",
  "links": {
    "paper": "https://doi.org/...",
    "code": "https://github.com/Dr-irshad/repo",
    "project": "https://example.com/project"
  }
}
```

`kind` is `project` or `publication`. Any author name containing "Irshad" is shown in bold. Leave a link out, or set it to an empty string, and that pill is hidden. If `code` and `project` are the same URL, only Code is shown.

Set `status` to `Under review` for the amber badge.

### Last updated

Change `LAST_UPDATED` at the top of `js/main.js` (`YYYY-MM-DD`). The footer formats it in English.

### Visitor counter

The footer shows an em dash until a counter is connected. Set `COUNTER_URL` in `js/main.js` to an endpoint that returns JSON with `value`, `count`, or `visits`. [GoatCounter](https://www.goatcounter.com/) or a self-hosted count is a better fit than a public hit badge, because the number then measures this site.

The residential address and mobile number from the CV are not on the page. Add a phone line in the contact list in `index.html` if you want it public.

## Publish on GitHub Pages

1. Create a repository named `Dr-irshad.github.io` on the account [github.com/Dr-irshad](https://github.com/Dr-irshad). The repository name has to match the account.
2. Copy the **contents** of this folder to the repository root (`index.html` at the top, not inside another folder).
3. Push to the `main` branch.
4. In the repository, open Settings, then Pages, and deploy from branch `main` and folder `/ (root)`.
5. The site will be at `https://dr-irshad.github.io/`.

GitHub serves the JSON file over HTTP, so the cards load without a build step.

## Folder map

```
index.html
README.md
css/style.css
js/main.js
data/publications.json
assets/profile.jpg
assets/favicon.svg
assets/papers/
```
