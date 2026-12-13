# APKDrop

A static APK directory in plain HTML, CSS and JavaScript. No build step, no backend. The page reads `apks.json` and builds the cards.

## Add an app

Add an object to the `apps` array in `apks.json`:

```json
{
  "name": "Example",
  "url": "https://example.com/app.apk",
  "version": "1.0",
  "category": "Games",
  "description": "One or two lines shown on the card.",
  "full_description": "Longer text shown in the details window.",
  "icon_url": "icons/example/icon.png"
}
```

`name` and `url` (http or https) are required. Everything else is optional.

| Optional field | Format |
| --- | --- |
| `id` | Used in the share link. Defaults to the name. Set it if you may rename the app. |
| `size_bytes` | Whole number of bytes |
| `sha256` | 64 hex characters |
| `updated` | `YYYY-MM-DD`, enables the "Recently updated" sort |
| `min_android` | Text, for example `8.0+` |
| `button` | Button label, default `Download`. Use something like `Get it` for store pages. |

To get `size_bytes` and `sha256`, download the APK and run `python tools/apk_info.py app.apk` (Python 3.8 or newer).

Icons go in `icons/<app-id>/icon.png`. File names are case-sensitive on GitHub Pages. A square image of about 192 px is enough.

## App pages

Each app has a page at `app/?id=<id>`. Entries hosted on apkvision.org do not get one and use the details window on the home page.

## Preview locally

```
python -m http.server 8000
```

Then open `http://localhost:8000`. Opening `index.html` directly from disk will not load the list.

## Publish with GitHub Pages

In **Settings → Pages**, choose **Deploy from a branch**, then branch `main` and folder `/(root)`.

APKDrop links to third-party download hosts. It does not store or scan APK files.
