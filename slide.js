// The pages slide with a browser feature called View Transitions (see the end of style.css).
// This file only picks the direction: going to a page further left in the menu slides back.
const order = ['index', 'about', 'work'];
const place = (url) => Math.max(0, order.indexOf(new URL(url).pathname.slice(1).replace('.html', '')));

addEventListener('pagereveal', (event) => {
  const from = window.navigation?.activation?.from;
  if (!event.viewTransition || !from?.url) return;
  if (place(location.href) < place(from.url)) event.viewTransition.types.add('back');
});
