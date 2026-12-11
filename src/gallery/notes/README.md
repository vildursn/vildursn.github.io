# Notes (the notebook)

Each `.md` text file is one page in the notebook. Create one with **Add file**, **Create new file**, name it ending in `.md` (for example `01_first-note.md`), write, and commit. Or write it on your computer and upload it.

Simplest form: the first line is the title, the rest is the text.

```
My first note
Today I planted tomatoes.
```

With details at the top (all optional):

```
---
title: My first note
date: 2024-07-03
image: tomatoes.jpg
---
Today I planted tomatoes.
```

**Picture:** upload an image into this folder and either name it in `image:` as above, or give it the **same name** as the note (`01_first-note.md` and `01_first-note.jpg`) and it is picked up automatically.

**Order:** by file name, A to Z, with numbers counted properly. Start names with `01_`, `02_` or a date (`2024-07-03_tomatoes.md`) to control it.

## How to add something

1. On github.com, open this folder (you are here).
2. Click **Add file**, then **Upload files**.
3. Drag your files in, scroll down and click **Commit changes**.

The site updates by itself about a minute after you commit. Large phone photos are fine: they are shrunk automatically for the website, and the originals stay here.

To remove or rename something, click the file, then the `...` menu.

Files starting with `_` or `.` are ignored, so you can park things with a `_` in front. Supported pictures: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`. iPhone `.HEIC` photos do not work in browsers: export them as JPG first (the build will tell you if one slips in, but it will not break).
