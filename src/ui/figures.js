// The characters, drawn as inline SVG so the game needs no image files.

/** Tika the glow-worm, the child's guide. */
export function tika() {
  return `<svg class="tika" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="34" cy="62" rx="22" ry="12" transform="rotate(-28 34 62)" fill="#cfe9ff" opacity=".7"/>
    <ellipse cx="86" cy="62" rx="22" ry="12" transform="rotate(28 86 62)" fill="#cfe9ff" opacity=".7"/>
    <ellipse cx="60" cy="84" rx="22" ry="26" fill="#ffd95a"/>
    <ellipse cx="60" cy="93" rx="15" ry="14" fill="#fff6c2"/>
    <path d="M48 26 Q44 12 36 10 M72 26 Q76 12 84 10" fill="none" stroke="#ffb347" stroke-width="3" stroke-linecap="round"/>
    <circle cx="36" cy="10" r="4" fill="#ffd95a"/><circle cx="84" cy="10" r="4" fill="#ffd95a"/>
    <circle cx="60" cy="46" r="24" fill="#ffb347"/>
    <circle cx="51" cy="44" r="7" fill="#fff"/><circle cx="69" cy="44" r="7" fill="#fff"/>
    <circle cx="52.5" cy="45" r="3.4" fill="#2b1d4f"/><circle cx="70.5" cy="45" r="3.4" fill="#2b1d4f"/>
    <circle cx="44" cy="54" r="3.5" fill="#ff8fa3" opacity=".7"/><circle cx="76" cy="54" r="3.5" fill="#ff8fa3" opacity=".7"/>
    <path d="M53 56 Q60 63 67 56" fill="none" stroke="#2b1d4f" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

function fluff() {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const r = i % 2 ? 37 : 46;
    const a = (i / 28) * Math.PI * 2;
    pts.push(`${(60 + r * Math.cos(a)).toFixed(1)},${(64 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" stroke-width="5" stroke-linejoin="round"/>`;
}

const BODIES = {
  fluff,
  drop: () => '<path d="M60 12 C84 46 102 64 102 82 A42 30 0 0 1 18 82 C18 64 36 46 60 12Z"/>',
  cloud: () => '<circle cx="38" cy="72" r="26"/><circle cx="82" cy="72" r="26"/><circle cx="60" cy="54" r="30"/><rect x="38" y="74" width="44" height="24" rx="10"/>',
  rock: () => '<polygon points="22,100 12,64 32,30 68,18 100,42 108,82 94,100" stroke-width="6" stroke-linejoin="round"/>',
  bat: () => '<path d="M44 58 L6 34 L16 60 L4 74 L26 74 L44 84Z M76 58 L114 34 L104 60 L116 74 L94 74 L76 84Z" stroke-width="4" stroke-linejoin="round"/><circle cx="60" cy="66" r="32"/><path d="M42 40 L38 20 L54 36Z M78 40 L82 20 L66 36Z" stroke-width="3" stroke-linejoin="round"/>',
  blot: () => '<circle cx="60" cy="64" r="36"/><circle cx="20" cy="50" r="9"/><circle cx="100" cy="54" r="11"/><circle cx="30" cy="98" r="10"/><circle cx="92" cy="96" r="8"/><circle cx="60" cy="18" r="8"/><circle cx="96" cy="26" r="5"/>',
  giant: () => '<rect x="24" y="14" width="72" height="94" rx="26"/>',
  knot: () => '<circle cx="60" cy="64" r="40"/><path d="M92 92 Q112 100 104 114 Q98 120 92 112" fill="none" stroke-width="6" stroke-linecap="round"/>',
  squid: () => '<path d="M60 14 C90 14 100 40 100 62 L100 84 H20 L20 62 C20 40 30 14 60 14Z"/>' +
    [24, 40, 56, 72, 88].map((x, i) => `<path d="M${x + 4} 82 Q${x - 6 + (i % 2) * 12} 98 ${x + 4} 112" fill="none" stroke-width="10" stroke-linecap="round"/>`).join(''),
  count: () => '<path d="M60 22 C92 22 104 50 104 76 A44 30 0 0 1 16 76 C16 50 28 22 60 22Z"/>',
};

const EXTRAS = {
  knot: '<path d="M26 50 Q60 22 94 50 M22 70 Q60 100 98 70 M40 30 Q30 64 44 98 M80 30 Q92 64 76 98" fill="none" stroke="#2b1d4f" stroke-width="2.5" stroke-linecap="round" opacity=".28"/>',
  giant: '<path d="M34 78 Q60 122 86 78 Q60 90 34 78Z" fill="#fff" opacity=".85"/>',
  count: '<rect x="40" y="2" width="40" height="24" rx="3" fill="#2b1d4f"/><rect x="30" y="22" width="60" height="7" rx="3" fill="#2b1d4f"/><rect x="40" y="16" width="40" height="5" fill="#ff7a90"/>',
};

/**
 * A Wirrling (boss). Grumpy while under Graf Wirrwarr's spell, smiling once freed.
 * @param {{form: string, farbe: string}} boss
 * @param {boolean} friendly
 */
export function wirrling(boss, friendly = false) {
  const body = (BODIES[boss.form] || BODIES.drop)();
  const brows = friendly
    ? ''
    : '<path d="M38 48 L54 54 M82 48 L66 54" stroke="#2b1d4f" stroke-width="4" stroke-linecap="round"/>';
  const mouth = friendly
    ? '<path d="M48 78 Q60 90 72 78" fill="none" stroke="#2b1d4f" stroke-width="3.2" stroke-linecap="round"/>'
    : '<path d="M48 84 Q60 74 72 84" fill="none" stroke="#2b1d4f" stroke-width="3.2" stroke-linecap="round"/>';
  return `<svg class="wirrling" viewBox="0 0 120 120" aria-hidden="true">
    <g fill="${boss.farbe}" stroke="${boss.farbe}">${body}</g>
    <circle cx="48" cy="62" r="9" fill="#fff"/><circle cx="72" cy="62" r="9" fill="#fff"/>
    <circle cx="49.5" cy="63" r="4.2" fill="#2b1d4f"/><circle cx="70.5" cy="63" r="4.2" fill="#2b1d4f"/>
    ${brows}${mouth}${EXTRAS[boss.form] || ''}
  </svg>`;
}
