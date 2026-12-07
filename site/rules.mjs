const BASE_URL = 'https://benringia.github.io/projects/';

export const pagePath = (id) => (id === 'all' ? 'index.html' : `${id}/index.html`);

export const pageUrl = (id) => (id === 'all' ? BASE_URL : `${BASE_URL}${id}/`);

export const hrefTo = (fromId, toId) => {
  if (fromId === toId) return './';
  if (toId === 'all') return '../';
  return fromId === 'all' ? `${toId}/` : `../${toId}/`;
};

export const rootHref = (fromId, path) => (fromId === 'all' ? path : `../${path}`);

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
