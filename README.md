# APKDrop

A lightweight static APK directory. The website reads `apks.json` and builds the download cards automatically.

## Add an APK

Edit `apks.json` and add an object inside the `apps` array:

```json
{
  "apps": [
    {
      "name": "Delta",
      "url": "https://example.com/app.apk",
      "version": "2.0",
      "description": "Android app"
    }
  ]
}
```

Required fields: `name` and `url`. The URL must use `https://` or `http://`. Version and description are optional. Use valid JSON (double quotes, commas between objects).

Commit the change and refresh the site. APKDrop links to the original download host; it does not store or scan APK files.

## Publish with GitHub Pages

1. Open the repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then save.
4. Wait for GitHub Pages to publish. The site URL will be shown in that Pages section and usually looks like `https://xlaysdev.github.io/APKDrop/`.

The site uses plain HTML, CSS and JavaScript; no build step or backend is required.
