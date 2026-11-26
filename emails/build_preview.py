"""Builds each email's browser preview (index.html) from its Mailchimp template (template.html).

The template is what goes into the email platform: absolute image URLs and merge tags. The preview is the same email
with the images loaded from the folder and the merge tags filled with sample values, so it reads well in a browser.

Usage: python emails/build_preview.py
"""
import pathlib

HERE = pathlib.Path(__file__).parent
SITE = "https://benringia.github.io/projects/emails/"

# Mailchimp merge tags and the sample values the preview shows instead
SAMPLE = {
    "*|IF:FNAME|*Hi *|FNAME|*,*|ELSE:|*Hi there,*|END:IF|*": "Hi Alex,",
    "*|MC_PREVIEW_TEXT|*": "Grade medals, the Frontier pack and free luck on Sundays.",
    "*|ARCHIVE|*": "./",
    "*|UPDATE_PROFILE|*": "#preferences",
    "*|UNSUB|*": "#unsubscribe",
    "*|LIST:ADDRESSLINE|*": "One More Pack on Roblox",
}


def build(folder: pathlib.Path) -> None:
    html = (folder / "template.html").read_text(encoding="utf-8")
    html = html.replace(SITE + folder.name + "/images/", "images/")
    for tag, value in SAMPLE.items():
        html = html.replace(tag, value)
    if "*|" in html:
        raise SystemExit(f"{folder.name}: a merge tag has no sample value")
    (folder / "index.html").write_text(html, encoding="utf-8")
    print(f"built {folder.name}/index.html ({len(html.encode('utf-8')) // 1024} KB)")


if __name__ == "__main__":
    for template in sorted(HERE.glob("*/template.html")):
        build(template.parent)
