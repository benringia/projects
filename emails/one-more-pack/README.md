# One More Pack: monthly update email

A marketing email (EDM) for One More Pack, my Roblox card shop game.

- [Preview in the browser](https://benringia.github.io/projects/emails/one-more-pack/) (sample name and links filled in)
- [`template.html`](template.html): the Mailchimp-ready template, with absolute image URLs and merge tags

## How it's built

- 600px layout built from tables with inline styles. A small `<style>` block holds the mobile and dark mode rules for
  the clients that read it.
- Hybrid columns: inline-block columns that stack on narrow screens without media queries (the Gmail app on non-Gmail
  accounts ignores them), with ghost tables so Outlook on Windows keeps them side by side.
- Bulletproof buttons: padded links, and VML `roundrect` buttons for Outlook.
- Dark mode: `color-scheme` meta tags, `prefers-color-scheme` rules for Apple Mail and iOS, `[data-ogsc]` / `[data-ogsb]`
  rules for Outlook.com, and a dark version of the card image that swaps in.
- Hidden preview text padded with zero-width characters so the body copy doesn't leak into the inbox preview.
- Accessibility: `lang`, `role="presentation"` on layout tables, real text headings, alt text on every image (empty
  alt on decorative icons), main copy at 16px and colour contrast of 4.5:1 or better in both modes.
- Mailchimp merge tags: first name with a fallback, view in browser, preferences, unsubscribe, address line and the
  campaign's preview text.
- UTM parameters on every link, for campaign tracking.
- The HTML is 27 KB, well under the 102 KB where Gmail clips a message.

## Files

| File | What it is |
|---|---|
| `template.html` | The template to load into Mailchimp |
| `index.html` | The browser preview with sample values, built from the template by `../build_preview.py` (full image URLs, so its code still shows the images pasted anywhere) |
| `images/` | Images sized at 2x for sharp screens, compressed (JPG for photos, PNG for cut-outs) |

Rebuild the preview after editing the template: `python emails/build_preview.py`.
