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

// The hero's three cards: the page's featured projects in order (the first in front), topped up with its first More
// than pick when it features only two.
export const heroCards = (id, roles) => {
  const page = roles.find((role) => role.id === id);
  if (!page) throw new Error(`Unknown page: ${id}`);
  const picks = [...page.featured];
  for (const { projectId } of othersFor(id, roles)) if (picks.length < 3 && !picks.includes(projectId)) picks.push(projectId);
  return picks.slice(0, 3).map((projectId) => ({ projectId }));
};

export const briefName = (name) => name.split(',')[0].trim();

export const heroLive = (picture) => {
  if (picture.scene) return { live: picture.live, src: sceneFiles(picture.scene, picture.live).desk.live };
  if (picture.live === 'clip') return { live: 'clip', src: picture.clip };
  if (picture.live === 'tilt') return { live: 'tilt', src: null };
  throw new Error(`Unknown live kind: "${picture.live}"`);
};
