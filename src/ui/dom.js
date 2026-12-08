/**
 * Tiny element builder: h('button', { class: 'btn', onclick: fn }, 'Los!').
 * `html` is meant for the game's own SVG figures only – never pass text a player typed.
 */
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : String(kid));
  }
  return el;
}

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z"/></svg>';

/** Three stars, `count` of them filled. */
export function stars(count, cls = '') {
  const el = h('span', { class: `stars ${cls}`, role: 'img', 'aria-label': `${count} von 3 Sternen` });
  for (let i = 0; i < 3; i++) el.append(h('span', { class: i < count ? 'star star--on' : 'star', html: STAR }));
  return el;
}
