// When the page's header and below-the-hero scripts act. Free of the page so the tests can run them.

// The header turns into the pill once the page has scrolled past this many pixels.
export const PILL_AT = 16;

export const isPill = (scrollY) => scrollY > PILL_AT;

// Everything below the hero loads at once when the page opens scrolled or at a link to a place on it, else on the first scroll.
export const belowNow = ({ scrollY, hash }) => scrollY > 0 || !['', '#', '#top'].includes(hash);
