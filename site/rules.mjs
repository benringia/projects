const BASE_URL = 'https://benringia.github.io/projects/';

export const pagePath = (id) => (id === 'all' ? 'index.html' : `${id}/index.html`);

export const pageUrl = (id) => (id === 'all' ? BASE_URL : `${BASE_URL}${id}/`);

export const hrefTo = (fromId, toId) => {
  if (fromId === toId) return './';
  if (toId === 'all') return '../';
  return fromId === 'all' ? `${toId}/` : `../${toId}/`;
};

export const rootHref = (fromId, path) => (fromId === 'all' ? path : `../${path}`);

// A scene's files for each screen, from the repo's root: the still, its small copy, and what moves on hover
// (a tall screenshot, a second view or a clip). Sizes are what tools/make-scenes.py writes.
const SCREENS = { desk: { width: 800, height: 505, smallWidth: 400 }, phone: { width: 300, height: 649, smallWidth: 150 } };
const LIVE = {
  tour: (name, screen) => `img/scenes/${name}-${screen}-tour.webp`,
  views: (name, screen) => `img/scenes/${name}-${screen}-2.webp`,
  clip: (name, screen) => `video/${name}-${screen}.mp4`,
};

export const sceneFiles = (name, live) => {
  if (!Object.hasOwn(LIVE, live)) throw new Error(`Unknown live kind: "${live}"`);
  return Object.fromEntries(Object.entries(SCREENS).map(([screen, { width, height, smallWidth }]) => [screen, {
    src: `img/scenes/${name}-${screen}.webp`,
    small: `img/scenes/${name}-${screen}-${smallWidth}.webp`,
    width,
    height,
    smallWidth,
    live: LIVE[live](name, screen),
  }]));
};

export const othersFor = (id, roles) => {
  const page = roles.find((role) => role.id === id);
  if (!page) throw new Error(`Unknown page: ${id}`);
  if (id === 'all') return [];
  return roles
    .filter((role) => role.id !== 'all' && role.id !== id)
    .map((role) => {
      const projectId = role.featured.find((featuredId) => !page.featured.includes(featuredId));
      if (!projectId) throw new Error(`No project to show from ${role.id} on ${id}`);
      return { roleId: role.id, projectId };
    });
};

// The shelf's base order: all nine projects with a live page or cover art, hues mixed so neighbours differ.
// devStore stays off the shelf (no live page, only landscape art), and so does testemp, an older client store.
export const SHELF = ['ilivfit', 'ompEmail', 'kiln', 'game', 'kyc', 'foofash', 'landing', 'fish', 'triage'];
const CENTRE = (SHELF.length - 1) / 2;

// A page's shelf: the base order turned so the page's lead project stands centre (slot 4). A turn, not a shuffle,
// so neighbours stay neighbours and the tiles glide to their new slots when the page changes.
export const shelfOrder = (id, roles) => {
  const page = roles.find((role) => role.id === id);
  if (!page) throw new Error(`Unknown page: ${id}`);
  const lead = page.featured.find((projectId) => SHELF.includes(projectId));
  if (!lead) throw new Error(`${id}: no shelf project among its featured, so the shelf has no centre`);
  const at = SHELF.indexOf(lead);
  return SHELF.map((_, i) => SHELF[(i + at - CENTRE + SHELF.length) % SHELF.length]);
};

// Where a shelf tile takes a click: its project on this page, or, for a project this page doesn't lay out, the same
// project on its own role's page (the tile glides there in the page slide).
export const shelfHref = (id, projectId, hue, roles) => {
  const page = roles.find((role) => role.id === id);
  const onPage = page.featured.includes(projectId) || othersFor(id, roles).some((other) => other.projectId === projectId);
  if (onPage) return `#project-${projectId}`;
  const home = roles.find((role) => role.id === hue);
  if (!home || !home.featured.includes(projectId)) throw new Error(`${projectId} is laid out neither on ${id} nor on its own page`);
  return `${hrefTo(id, hue)}#project-${projectId}`;
};

// What a shelf tile shows and plays: the phone side of a scene, or a flat picture's small copy, which stays still
// (its moving file belongs to the desk window).
export const shelfTile = (picture) => {
  if (picture.scene) {
    const { phone } = sceneFiles(picture.scene, picture.live);
    const { src, small, width, height, smallWidth, live } = phone;
    return { src, small, width, height, smallWidth, live: picture.live, liveSrc: live };
  }
  const { small } = picture;
  if (!small) throw new Error(`${picture.src} has no small copy for a shelf tile`);
  return { src: small.src, small: null, width: small.width, height: small.height, smallWidth: null, live: null, liveSrc: null };
};

// The desk window over the spotlit tile: the computer side of a scene, or the flat picture itself; what moves in it
// comes from heroLive.
export const shelfDesk = (picture) => {
  const { live, src: liveSrc } = heroLive(picture);
  if (picture.scene) {
    const { desk } = sceneFiles(picture.scene, picture.live);
    const { src, small, width, height, smallWidth } = desk;
    return { src, small, width, height, smallWidth, live, liveSrc };
  }
  const { small } = picture;
  return { src: picture.src, small: small?.src ?? null, width: picture.width, height: picture.height, smallWidth: small?.width ?? null, live, liveSrc };
};

export const briefName = (name) => name.split(',')[0].trim();

export const heroLive = (picture) => {
  if (picture.scene) return { live: picture.live, src: sceneFiles(picture.scene, picture.live).desk.live };
  if (picture.live === 'clip') return { live: 'clip', src: picture.clip };
  if (picture.live === 'tilt') return { live: 'tilt', src: null };
  throw new Error(`Unknown live kind: "${picture.live}"`);
};
