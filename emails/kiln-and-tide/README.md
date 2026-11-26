# Kiln & Tide: Black Friday early access email

A promotional email for Kiln & Tide, a fictional ceramics studio, built as a sample. The brand, products, prices and the
review are made up.

- [Preview in the browser](https://benringia.github.io/projects/emails/kiln-and-tide/) (sample name and links filled in)
- [`template.html`](template.html): the Klaviyo-ready template, with full image URLs and template tags
- [`template-mailchimp.html`](template-mailchimp.html): the same email for Mailchimp, its tags translated to merge
  tags (first name with a fallback, view in browser, update profile, unsubscribe, company and address)

## How it's built

- Background-image hero with live text over it: a CSS background for most clients, a VML `rect` and `fill` for Outlook on
  Windows, and a solid colour behind both for when images are off. The top of the photo has a dark shade baked in, so
  the white text stays readable in every client, whatever it does with the image.
- Product grid: two rows of two that stay two-up on phones (a media query halves each column). Clients that ignore
  media queries stack them one per row instead.
- Bulletproof buttons (VML for Outlook), a dashed discount-code box and a review block with stars.
- Dark mode for Apple Mail, iOS and Outlook.com, with the teal button lightened so it still stands out on the dark
  background.
- Klaviyo template tags: first name with a default, view in browser, manage preferences, unsubscribe, and the
  organization's name and address.
- UTM parameters on every link. The shop links point at example.com, since the brand isn't real.
- The HTML is 29 KB, well under the 102 KB where Gmail clips a message.

The preview and the Mailchimp copy are built from the template by `../build_preview.py`, so the three never drift
apart, and the accessibility checks (alt text, real text headings, 4.5:1 contrast in both modes) follow the
[One More Pack email](../one-more-pack/).

## Photos

All from Unsplash, under the [Unsplash License](https://unsplash.com/license):

- Hero mugs and the Shoreline bowl: [Tom Crew](https://unsplash.com/photos/white-ceramic-mug-lot-on-white-surface-oHrC8V_XRU4)
  ([bowl](https://unsplash.com/photos/closeup-photo-of-white-bowl-on-white-surface-Mz__0nr1AM8))
- Sea Salt mugs: [Sareh Askarzadeh](https://unsplash.com/photos/a-couple-of-white-mugs-sitting-on-top-of-a-table-7FdGXKejOE0)
- Dune bud vase: [Kasia Sikorska](https://unsplash.com/photos/a-white-vase-sitting-on-top-of-a-white-table-71EoX-X3LNU)
- Tidepool serving bowl: [Susan Wilkinson](https://unsplash.com/photos/green-ceramic-bowl-on-white-table-OXOz4wP7QhY)
- Potter at the wheel: [Courtney Cook](https://unsplash.com/photos/person-in-white-shirt-and-blue-denim-jeans-QRVSQH7OeX4)

Cropped and resized for email (2x for sharp screens), with the hero's top shaded for the text.
