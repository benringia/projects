// A page that arrives by a slide skips the cards' deal-in (css/site.css). A classic script, so it listens in time.
addEventListener('pagereveal', (event) => {
  if (event.viewTransition) document.documentElement.classList.add('is-arriving');
});
