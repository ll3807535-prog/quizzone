/**
 * 24 Distinct Colorful Animated Cartoon Student Avatars
 * Supports varied outfits, hairstyles, skin tones, and accessories.
 * Uses CSS keyframe classes: av-body-bounce, av-head-tilt, av-eyes, av-arm-wave, av-celebrate.
 */

export const AVATARS = [
  { id: 'astro-leo', name: 'Astro Leo', skin: '#f6c39b', hair: '#3b2417', hairStyle: 'spiky', outfit: 'space', outfitColor: '#e2e8f0', accent: '#6366f1', accessory: 'visor' },
  { id: 'pixel-maya', name: 'Pixel Maya', skin: '#d9916b', hair: '#1e1b4b', hairStyle: 'buns', outfit: 'hoodie', outfitColor: '#8b5cf6', accent: '#22d3ee', accessory: 'headphones' },
  { id: 'cyber-kai', name: 'Cyber Kai', skin: '#fde0c8', hair: '#06b6d4', hairStyle: 'fade', outfit: 'jacket', outfitColor: '#0f172a', accent: '#22d3ee', accessory: 'goggles' },
  { id: 'sunny-zara', name: 'Sunny Zara', skin: '#8d5524', hair: '#1f1612', hairStyle: 'afro', outfit: 'overall', outfitColor: '#f59e0b', accent: '#fef08a', accessory: 'starclip' },
  { id: 'dj-mateo', name: 'DJ Mateo', skin: '#e0ac69', hair: '#27272a', hairStyle: 'curly', outfit: 'hoodie', outfitColor: '#ef4444', accent: '#fbbf24', accessory: 'headphones' },
  { id: 'bookworm-nia', name: 'Bookworm Nia', skin: '#c68642', hair: '#451a03', hairStyle: 'braids', outfit: 'cardigan', outfitColor: '#10b981', accent: '#fef3c7', accessory: 'glasses' },
  { id: 'skater-toby', name: 'Skater Toby', skin: '#ffdbac', hair: '#d97706', hairStyle: 'messy', outfit: 'tee', outfitColor: '#3b82f6', accent: '#f43f5e', accessory: 'cap' },
  { id: 'wizard-eli', name: 'Wizard Eli', skin: '#f1c27d', hair: '#cbd5e1', hairStyle: 'wavy', outfit: 'robe', outfitColor: '#6d28d9', accent: '#fbbf24', accessory: 'hat-wizard' },
  { id: 'chef-chloe', name: 'Chef Chloe', skin: '#fde2c4', hair: '#92400e', hairStyle: 'ponytail', outfit: 'apron', outfitColor: '#f8fafc', accent: '#fb7185', accessory: 'hat-chef' },
  { id: 'ninja-ren', name: 'Ninja Ren', skin: '#f3cfa4', hair: '#0f172a', hairStyle: 'spiky', outfit: 'kimono', outfitColor: '#312e81', accent: '#ef4444', accessory: 'headband' },
  { id: 'artist-mila', name: 'Artist Mila', skin: '#e6b89c', hair: '#db2777', hairStyle: 'bob', outfit: 'overall', outfitColor: '#ec4899', accent: '#fde047', accessory: 'beret' },
  { id: 'gamer-noah', name: 'Gamer Noah', skin: '#a5694f', hair: '#18181b', hairStyle: 'curly', outfit: 'hoodie', outfitColor: '#2563eb', accent: '#34d399', accessory: 'headset' },
  { id: 'rocket-ava', name: 'Rocket Ava', skin: '#ffdbb4', hair: '#7c2d12', hairStyle: 'long', outfit: 'jacket', outfitColor: '#f97316', accent: '#38bdf8', accessory: 'goggles' },
  { id: 'music-omar', name: 'Music Omar', skin: '#7c4b2c', hair: '#111827', hairStyle: 'fade', outfit: 'jacket', outfitColor: '#7c3aed', accent: '#f472b6', accessory: 'glasses' },
  { id: 'eco-iris', name: 'Eco Iris', skin: '#eec1ad', hair: '#059669', hairStyle: 'wavy', outfit: 'cardigan', outfitColor: '#16a34a', accent: '#bef264', accessory: 'flower' },
  { id: 'captain-max', name: 'Captain Max', skin: '#d2996c', hair: '#3f2a1d', hairStyle: 'parted', outfit: 'jacket', outfitColor: '#0284c7', accent: '#fbbf24', accessory: 'cap' },
  { id: 'starlight-ruby', name: 'Starlight Ruby', skin: '#f9d5b7', hair: '#8b5cf6', hairStyle: 'buns', outfit: 'robe', outfitColor: '#c026d3', accent: '#fde047', accessory: 'crown' },
  { id: 'dino-sam', name: 'Dino Sam', skin: '#f2c19c', hair: '#15803d', hairStyle: 'hood-dino', outfit: 'hoodie', outfitColor: '#22c55e', accent: '#facc15', accessory: 'none' },
  { id: 'detective-vera', name: 'Detective Vera', skin: '#ba7a52', hair: '#292524', hairStyle: 'bob', outfit: 'cardigan', outfitColor: '#b45309', accent: '#fef08a', accessory: 'glasses' },
  { id: 'bot-finn', name: 'Bot Finn', skin: '#94a3b8', hair: '#38bdf8', hairStyle: 'antenna', outfit: 'robot', outfitColor: '#475569', accent: '#22d3ee', accessory: 'visor' },
  { id: 'bubble-priya', name: 'Bubble Priya', skin: '#a8643c', hair: '#1e1b4b', hairStyle: 'long', outfit: 'tee', outfitColor: '#f43f5e', accent: '#fbcfe8', accessory: 'bow' },
  { id: 'comet-hugo', name: 'Comet Hugo', skin: '#f6cda8', hair: '#eab308', hairStyle: 'messy', outfit: 'hoodie', outfitColor: '#4f46e5', accent: '#38bdf8', accessory: 'beanie' },
  { id: 'petal-hana', name: 'Petal Hana', skin: '#ffe0c7', hair: '#18181b', hairStyle: 'ponytail', outfit: 'kimono', outfitColor: '#fb7185', accent: '#fde047', accessory: 'flower' },
  { id: 'spark-liam', name: 'Spark Liam', skin: '#c88a5d', hair: '#ea580c', hairStyle: 'spiky', outfit: 'hoodie', outfitColor: '#0d9488', accent: '#fde047', accessory: 'cat-ears' },
];

export function getAvatarById(id) {
  return AVATARS.find((a) => a.id === id) || AVATARS[0];
}

function renderHairBack(av) {
  if (av.hairStyle === 'long') {
    return `<path d="M26 42 C24 58, 25 70, 31 74 L69 74 C75 70, 76 58, 74 42 Z" fill="${av.hair}"/>`;
  }
  if (av.hairStyle === 'wavy') {
    return `<path d="M25 40 Q21 56 27 68 Q34 72 50 72 Q66 72 73 68 Q79 56 75 40 Z" fill="${av.hair}"/>`;
  }
  if (av.hairStyle === 'afro') {
    return `<circle cx="50" cy="36" r="26" fill="${av.hair}"/>`;
  }
  if (av.hairStyle === 'bob') {
    return `<path d="M26 40 C24 55, 28 62, 34 62 L66 62 C72 62, 76 55, 74 40 Z" fill="${av.hair}"/>`;
  }
  if (av.hairStyle === 'braids') {
    return `
      <rect x="24" y="42" width="8" height="28" rx="4" fill="${av.hair}"/>
      <rect x="68" y="42" width="8" height="28" rx="4" fill="${av.hair}"/>
      <circle cx="28" cy="70" r="3" fill="${av.accent}"/>
      <circle cx="72" cy="70" r="3" fill="${av.accent}"/>
    `;
  }
  return '';
}

function renderHairFront(av) {
  switch (av.hairStyle) {
    case 'spiky':
      return `<path d="M29 38 L33 20 L42 29 L50 15 L58 29 L67 20 L71 38 Q50 31 29 38 Z" fill="${av.hair}"/>`;
    case 'buns':
      return `
        <circle cx="30" cy="24" r="9" fill="${av.hair}"/>
        <circle cx="70" cy="24" r="9" fill="${av.hair}"/>
        <path d="M29 38 Q50 22 71 38 Q50 32 29 38 Z" fill="${av.hair}"/>
      `;
    case 'fade':
      return `<path d="M30 37 C30 22, 70 22, 70 37 Q50 30 30 37 Z" fill="${av.hair}"/>`;
    case 'curly':
      return `
        <circle cx="34" cy="26" r="7" fill="${av.hair}"/>
        <circle cx="45" cy="21" r="8" fill="${av.hair}"/>
        <circle cx="57" cy="22" r="8" fill="${av.hair}"/>
        <circle cx="66" cy="27" r="7" fill="${av.hair}"/>
      `;
    case 'messy':
      return `<path d="M27 38 C28 22, 46 18, 56 22 C67 19, 73 27, 72 38 L62 31 L53 35 L42 30 Z" fill="${av.hair}"/>`;
    case 'ponytail':
      return `
        <path d="M68 30 Q84 26 80 48 Q74 44 70 38 Z" fill="${av.hair}"/>
        <path d="M29 38 Q50 20 71 38 Q50 31 29 38 Z" fill="${av.hair}"/>
      `;
    case 'parted':
      return `<path d="M29 39 C30 21, 70 21, 71 39 Q55 30 46 36 Q38 30 29 39 Z" fill="${av.hair}"/>`;
    case 'hood-dino':
      return `
        <path d="M25 46 C24 18, 76 18, 75 46 L70 38 Q50 29 30 38 Z" fill="${av.outfitColor}"/>
        <polygon points="46,18 50,9 54,18" fill="${av.accent}"/>
        <polygon points="35,23 36,14 42,20" fill="${av.accent}"/>
        <polygon points="58,20 64,14 65,23" fill="${av.accent}"/>
      `;
    case 'antenna':
      return `
        <line x1="50" y1="24" x2="50" y2="12" stroke="${av.hair}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="50" cy="11" r="4.5" fill="${av.accent}"/>
      `;
    default:
      return `<path d="M29 38 Q50 21 71 38 Q50 32 29 38 Z" fill="${av.hair}"/>`;
  }
}

function renderAccessory(av) {
  switch (av.accessory) {
    case 'glasses':
      return `
        <g stroke="#1e293b" stroke-width="2.2" fill="rgba(255,255,255,0.18)">
          <circle cx="42" cy="44" r="6.5"/>
          <circle cx="58" cy="44" r="6.5"/>
          <line x1="48.5" y1="44" x2="51.5" y2="44"/>
        </g>`;
    case 'visor':
      return `<rect x="33" y="38" width="34" height="11" rx="5.5" fill="${av.accent}" fill-opacity="0.45" stroke="#fff" stroke-width="1.4"/>`;
    case 'goggles':
      return `
        <g>
          <rect x="31" y="25" width="38" height="5" rx="2.5" fill="#334155"/>
          <circle cx="41" cy="27" r="6" fill="#0f172a" stroke="${av.accent}" stroke-width="2"/>
          <circle cx="59" cy="27" r="6" fill="#0f172a" stroke="${av.accent}" stroke-width="2"/>
        </g>`;
    case 'headphones':
    case 'headset':
      return `
        <g>
          <path d="M26 44 C26 20, 74 20, 74 44" fill="none" stroke="${av.accent}" stroke-width="3.5" stroke-linecap="round"/>
          <rect x="22" y="39" width="7" height="13" rx="3.5" fill="#1e293b" stroke="${av.accent}" stroke-width="1.5"/>
          <rect x="71" y="39" width="7" height="13" rx="3.5" fill="#1e293b" stroke="${av.accent}" stroke-width="1.5"/>
        </g>`;
    case 'cap':
      return `
        <path d="M28 32 C30 18, 70 18, 72 32 Z" fill="${av.accent}"/>
        <path d="M27 32 L78 32 Q74 36 52 35 L27 32 Z" fill="#1e293b"/>`;
    case 'beanie':
      return `
        <path d="M29 33 C30 17, 70 17, 71 33 Z" fill="${av.accent}"/>
        <rect x="28" y="30" width="44" height="6" rx="3" fill="#fff" fill-opacity="0.25"/>
        <circle cx="50" cy="17" r="4.5" fill="#fff"/>`;
    case 'crown':
      return `<polygon points="36,26 40,14 50,21 60,14 64,26" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.5"/>`;
    case 'hat-wizard':
      return `
        <polygon points="33,29 50,6 67,29" fill="#4c1d95" stroke="#fbbf24" stroke-width="1.5"/>
        <ellipse cx="50" cy="29" rx="24" ry="4.5" fill="#5b21b6"/>`;
    case 'hat-chef':
      return `
        <path d="M35 28 C30 20, 38 12, 50 14 C62 12, 70 20, 65 28 Z" fill="#ffffff"/>
        <rect x="35" y="26" width="30" height="5" rx="2" fill="#e2e8f0"/>`;
    case 'beret':
      return `<ellipse cx="48" cy="24" rx="18" ry="7" transform="rotate(-12 48 24)" fill="#f43f5e"/>`;
    case 'headband':
      return `<rect x="29" y="29" width="42" height="5" rx="2.5" fill="${av.accent}"/>`;
    case 'starclip':
      return `<circle cx="65" cy="30" r="4" fill="#fde047"/>`;
    case 'flower':
      return `
        <g transform="translate(67,29)">
          <circle cx="0" cy="-3.5" r="3" fill="#f472b6"/>
          <circle cx="3.5" cy="0" r="3" fill="#f472b6"/>
          <circle cx="-3.5" cy="0" r="3" fill="#f472b6"/>
          <circle cx="0" cy="3.5" r="3" fill="#f472b6"/>
          <circle cx="0" cy="0" r="2.5" fill="#fde047"/>
        </g>`;
    case 'bow':
      return `
        <g transform="translate(66,27)">
          <polygon points="0,0 -7,-4 -7,4" fill="${av.accent}"/>
          <polygon points="0,0 7,-4 7,4" fill="${av.accent}"/>
          <circle cx="0" cy="0" r="2.2" fill="#fff"/>
        </g>`;
    case 'cat-ears':
      return `
        <polygon points="31,29 36,15 44,25" fill="${av.accent}"/>
        <polygon points="69,29 64,15 56,25" fill="${av.accent}"/>`;
    default:
      return '';
  }
}

function renderOutfit(av) {
  return `
    <g>
      <!-- Left resting arm -->
      <path d="M33 65 C25 69, 24 79, 29 83" stroke="${av.outfitColor}" stroke-width="8" stroke-linecap="round" fill="none"/>
      <circle cx="29" cy="83" r="4" fill="${av.skin}"/>

      <!-- Right waving arm -->
      <g class="av-arm-wave">
        <path d="M67 65 C76 62, 81 54, 79 47" stroke="${av.outfitColor}" stroke-width="8" stroke-linecap="round" fill="none"/>
        <circle cx="79" cy="46" r="4.2" fill="${av.skin}"/>
      </g>

      <!-- Torso -->
      <path d="M32 62 C32 57, 68 57, 68 62 L71 88 C71 91, 29 91, 29 88 Z" fill="${av.outfitColor}"/>
      <!-- Outfit detail -->
      <path d="M42 60 L50 69 L58 60" fill="none" stroke="${av.accent}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="50" cy="77" r="3.5" fill="${av.accent}" fill-opacity="0.85"/>
    </g>
  `;
}

/**
 * Generates animated SVG markup for a character avatar.
 * @param {string} avatarId
 * @param {object} opts { celebrate?: boolean, seedIndex?: number }
 */
export function renderAvatarSVG(avatarId, opts = {}) {
  const av = getAvatarById(avatarId);
  const idx = AVATARS.findIndex((a) => a.id === av.id);
  const delay = ((opts.seedIndex ?? idx) % 7) * 0.28;
  const dur = 2.2 + (((opts.seedIndex ?? idx) % 5) * 0.18);
  const celebrateClass = opts.celebrate ? 'av-celebrate' : '';
  const isBot = av.outfit === 'robot';

  return `
    <svg class="cartoon-avatar-svg ${celebrateClass}" viewBox="0 0 100 96" style="--av-delay:${delay}s; --av-dur:${dur}s;" aria-label="${av.name}">
      <ellipse cx="50" cy="90" rx="22" ry="4.5" fill="rgba(0,0,0,0.28)"/>
      <g class="av-body-bounce">
        ${renderOutfit(av)}
        <g class="av-head-tilt">
          ${renderHairBack(av)}
          <!-- Neck -->
          <rect x="45" y="54" width="10" height="8" rx="4" fill="${av.skin}"/>
          <!-- Ears -->
          <circle cx="29" cy="44" r="4.5" fill="${av.skin}"/>
          <circle cx="71" cy="44" r="4.5" fill="${av.skin}"/>
          <!-- Head -->
          ${isBot
            ? `<rect x="30" y="24" width="40" height="34" rx="11" fill="${av.skin}" stroke="${av.accent}" stroke-width="2"/>`
            : `<circle cx="50" cy="42" r="20" fill="${av.skin}"/>`}
          <!-- Cheeks -->
          <circle cx="37" cy="48" r="3.2" fill="#fb7185" fill-opacity="0.38"/>
          <circle cx="63" cy="48" r="3.2" fill="#fb7185" fill-opacity="0.38"/>
          <!-- Eyes -->
          <g class="av-eyes">
            <circle cx="42" cy="43" r="3.1" fill="#0f172a"/>
            <circle cx="58" cy="43" r="3.1" fill="#0f172a"/>
            <circle cx="43.1" cy="41.8" r="1.1" fill="#ffffff"/>
            <circle cx="59.1" cy="41.8" r="1.1" fill="#ffffff"/>
          </g>
          <!-- Smile -->
          <path d="M44 50 Q50 55 56 50" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
          ${renderHairFront(av)}
          ${renderAccessory(av)}
        </g>
      </g>
    </svg>
  `;
}
