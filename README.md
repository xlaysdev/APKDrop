# APKDrop

A lightweight static APK directory. The website reads `apks.txt` and builds the download cards automatically.

## Add an APK

Edit `apks.txt`. Add one app per line using this format:

```text
Name|https://example.com/app.apk|Version|Short description
```

Only the name and an absolute `https://` or `http://` URL are required. Version and description are optional. Lines starting with `#` are comments.

Example:

```text
Delta|https://example.com/Delta.apk|2.0|Android app
```

Commit the change and refresh the site. APKDrop links to the original download host; it does not store or scan APK files.

## Publish with GitHub Pages

1. Open the repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then save.
4. Wait for GitHub Pages to publish. The site URL will be shown in that Pages section and usually looks like `https://xlaysdev.github.io/APKDrop/`.

The site uses plain HTML, CSS and JavaScript; no build step or backend is required.
