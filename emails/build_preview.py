"""Builds each email's browser preview (index.html), and platform copies, from its template (template.html).

The template is what goes into the email platform: full image URLs and merge tags (Mailchimp) or template tags
(Klaviyo). The preview is the same email with the tags filled with sample values, so it reads well in a browser. It
keeps the full image URLs, so its code pasted into a platform still shows the images. An email built for one platform
can also get a copy for another, its tags translated (Kiln & Tide: Klaviyo, plus a Mailchimp copy).

Usage: python emails/build_preview.py
"""
import pathlib

HERE = pathlib.Path(__file__).parent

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

# Copies of a template for another platform: the file, its tags translated (longest first), and the tags it must not keep
KLAVIYO_TO_MAILCHIMP = {
    "Klaviyo-ready, with the template tags first_name (with a default), web_view_link, unsubscribe_link,\n    manage_preferences_link and organization.name / organization.full_address.":
        "Mailchimp copy of template.html (built by emails/build_preview.py), with the merge tags FNAME (with a\n    fallback), ARCHIVE, UNSUB, UPDATE_PROFILE, LIST:COMPANY and LIST:ADDRESSLINE.",
    "{{ first_name|default:'there' }}": "*|IF:FNAME|**|FNAME|**|ELSE:|*there*|END:IF|*",
    "{% web_view_link %}": "*|ARCHIVE|*",
    "{% manage_preferences_link %}": "*|UPDATE_PROFILE|*",
    "{% unsubscribe_link %}": "*|UNSUB|*",
    "{{ organization.name }}, {{ organization.full_address }}": "*|LIST:COMPANY|*, *|LIST:ADDRESSLINE|*",
    "{{ organization.name }}": "*|LIST:COMPANY|*",
    "utm_source=klaviyo": "utm_source=mailchimp",
}
COPIES = {
    "kiln-and-tide": [("template-mailchimp.html", KLAVIYO_TO_MAILCHIMP, ("{{", "{%", "klaviyo"))],
}
LEFTOVERS = ("*|", "{{", "{%")


def fill(html: str, tags: dict) -> str:
    for tag, value in tags.items():
        html = html.replace(tag, value)
    return html


def build(folder: pathlib.Path) -> None:
    template = (folder / "template.html").read_text(encoding="utf-8")
    preview = fill(template, SAMPLES[folder.name])
    left = [mark for mark in LEFTOVERS if mark in preview]
    if left:
        raise SystemExit(f"{folder.name}: a tag has no sample value ({', '.join(left)})")
    (folder / "index.html").write_text(preview, encoding="utf-8")
    print(f"built {folder.name}/index.html ({len(preview.encode('utf-8')) // 1024} KB)")
    for name, tags, banned in COPIES.get(folder.name, []):
        copy = fill(template, tags)
        kept = [mark for mark in banned if mark in copy.lower()]
        if kept:
            raise SystemExit(f"{folder.name}/{name}: still has {', '.join(kept)}")
        (folder / name).write_text(copy, encoding="utf-8")
        print(f"built {folder.name}/{name}")


if __name__ == "__main__":
    for template in sorted(HERE.glob("*/template.html")):
        build(template.parent)
