const MOVES = {
  '#emails': 'email/',
  '#fswebsites': 'shopify/',
  '#claudecode': 'ai/',
  '#bots': 'ai/',
  '#godotgames': 'ai/',
  '#recents': '#work',
  '#websites': '#more',
  '#jsapps': '#more',
  '#about': '#top',
  '#home': '#top',
};

export const oldLinkTarget = (hash) => Object.hasOwn(MOVES, hash) ? MOVES[hash] : null;

if (typeof location !== 'undefined') {
  const target = oldLinkTarget(location.hash);
  if (target !== null) location.replace(target);
}
