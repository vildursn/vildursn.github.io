# Postcards (the mailbox)

Each picture is the front of a postcard. The **file name** can hold the text on the back, in three parts separated by underscores, all optional:

`date_place_message.jpg`

| File name | Result |
| --- | --- |
| `2024-07-03_Lofoten_Wish you were here.jpg` | date 2024-07-03, place Lofoten, message "Wish you were here" |
| `Lofoten_Wish you were here.jpg` | place and message, no date |
| `2024-07-03_Lofoten.jpg` | date and place only |
| `Wish you were here.jpg` | message only (more than one word, no underscore) |
| `lofoten.jpg` | no text at all |

For a longer message (or one with characters that file names do not allow, like `?` or `/`), put a text file with the **same name** next to the picture: `lofoten.jpg` and `lofoten.txt`. The text file wins over the file name.

A number in front (`01_`, `02_`) is just for ordering and is not shown.

**Order:** by file name, A to Z, with numbers counted properly (`2` before `10`). Starting names with a date or `01_`, `02_` gives you control.

## How to add something

1. On github.com, open this folder (you are here).
2. Click **Add file**, then **Upload files**.
3. Drag your files in, scroll down and click **Commit changes**.

The site updates by itself about a minute after you commit. Large phone photos are fine: they are shrunk automatically for the website, and the originals stay here.

To remove or rename something, click the file, then the `...` menu.

Files starting with `_` or `.` are ignored, so you can park things with a `_` in front. Supported pictures: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`. iPhone `.HEIC` photos do not work in browsers: export them as JPG first (the build will tell you if one slips in, but it will not break).
