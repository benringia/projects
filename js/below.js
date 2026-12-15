// Everything below the hero: loaded by js/site.js on the first scroll, so the first screen stays small.
import './live.js';

const enhance = document.createElement('link');
enhance.rel = 'stylesheet';
enhance.href = new URL('../css/enhance.css', import.meta.url).href;
const loaded = new Promise((resolve) => {
  enhance.addEventListener('load', resolve, { once: true });
  enhance.addEventListener('error', resolve, { once: true });
});
document.head.append(enhance);
await loaded;

await Promise.all([import('./how.js'), import('./list.js'), import('./stage.js'), import('./ambient.js')]);
