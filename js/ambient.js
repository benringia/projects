// The page's light: a faint glow behind everything that takes the colour of the project in the middle of the screen,
// and is gold when none is there. The colour eases in css/enhance.css, for people who allow motion.
const ambient = document.createElement('div');
ambient.className = 'ambient';
ambient.setAttribute('aria-hidden', 'true');
document.body.prepend(ambient);

const crossing = new Set();
const update = () => {
  const spread = [...crossing].at(-1);
  if (spread) document.documentElement.style.setProperty('--amb', getComputedStyle(spread).getPropertyValue('--hue').trim());
  else document.documentElement.style.removeProperty('--amb');
};

const watcher = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) crossing.add(entry.target);
    else crossing.delete(entry.target);
  }
  update();
}, { rootMargin: '-45% 0px -45% 0px' });
for (const spread of document.querySelectorAll('.spread')) watcher.observe(spread);
