"""Builds each email's browser preview (index.html) from its platform template (template.html).

The template is what goes into the email platform: absolute image URLs and merge tags (Mailchimp) or template tags
(Klaviyo). The preview is the same email with the images loaded from the folder and the tags filled with sample
values, so it reads well in a browser.

Usage: python emails/build_preview.py
"""
import pathlib

HERE = pathlib.Path(__file__).parent
SITE = "https://benringia.github.io/projects/emails/"

# Each email's tags and the sample values its preview shows instead
SAMPLES = {
    # Mailchimp merge tags
    "one-more-pack": {
        "*|IF:FNAME|*Hi *|FNAME|*,*|ELSE:|*Hi there,*|END:IF|*": "Hi Alex,",
        "*|MC_PREVIEW_TEXT|*": "Grade medals, the Frontier pack and free luck on Sundays.",
        "*|ARCHIVE|*": "./",
        "*|UPDATE_PROFILE|*": "#preferences",
        "*|UNSUB|*": "#unsubscribe",
        "*|LIST:ADDRESSLINE|*": "One More Pack on Roblox",
    },
    # Klaviyo template tags
    "kiln-and-tide": {
        "{{ first_name|default:'there' }}": "Alex",
        "{% web_view_link %}": "./",
        "{% manage_preferences_link %}": "#preferences",
        "{% unsubscribe_link %}": "#unsubscribe",
        "{{ organization.name }}": "Kiln &amp; Tide",
        "{{ organization.full_address }}": "12 Harbour Lane, Seaside",
    },
}
LEFTOVERS = ("*|", "{{", "{%")


def build(folder: pathlib.Path) -> None:
    html = (folder / "template.html").read_text(encoding="utf-8")
    html = html.replace(SITE + folder.name + "/images/", "images/")
    for tag, value in SAMPLES[folder.name].items():
        html = html.replace(tag, value)
    left = [mark for mark in LEFTOVERS if mark in html]
    if left:
        raise SystemExit(f"{folder.name}: a tag has no sample value ({', '.join(left)})")
    (folder / "index.html").write_text(html, encoding="utf-8")
    print(f"built {folder.name}/index.html ({len(html.encode('utf-8')) // 1024} KB)")


if __name__ == "__main__":
    for template in sorted(HERE.glob("*/template.html")):
        build(template.parent)
