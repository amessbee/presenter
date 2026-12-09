// Generates the shared playing-card artwork in public/cards/.
//
//   npm run cards:generate
//
// Writes 52 faces named <rank><suit>.svg (ranks A 2-10 J Q K, suits S H D C,
// e.g. AS.svg, 10H.svg, QD.svg), a face-down back.svg, and index.json. Every card
// uses a 250 x 350 viewBox (poker proportions 5:7). Edit this script, not the SVGs.
import { mkdir, writeFile } from "node:fs/promises";

const out = new URL("../public/cards/", import.meta.url);
const W = 250;
const H = 350;
const RED = "#c62f3a";
const BLACK = "#1b1f24";
const EDGE = "#8f98a3";
const FONT = "'Helvetica Neue', Arial, sans-serif";
const COURT_FONT = "Georgia, 'Times New Roman', serif";

export const suits = {
  S: { name: "spades", symbol: "♠", color: BLACK, tint: "#edf0f4" },
  H: { name: "hearts", symbol: "♥", color: RED, tint: "#fbecec" },
  D: { name: "diamonds", symbol: "♦", color: RED, tint: "#fbecec" },
  C: { name: "clubs", symbol: "♣", color: BLACK, tint: "#edf0f4" },
};
export const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const rankNames = { A: "ace", J: "jack", Q: "queen", K: "king" };

// Suit shapes drawn in a 100 x 100 box.
const shapes = {
  S: '<path d="M50 4C80 28 100 46 100 64C100 80 88 90 74 90C64 90 56 85 52 78C53 88 57 95 64 100H36C43 95 47 88 48 78C44 85 36 90 26 90C12 90 0 80 0 64C0 46 20 28 50 4Z"/>',
  H: '<path d="M50 94C20 72 0 52 0 30C0 12 13 2 27 2C38 2 46 9 50 19C54 9 62 2 73 2C87 2 100 12 100 30C100 52 80 72 50 94Z"/>',
  D: '<path d="M50 0L88 50L50 100L12 50Z"/>',
  C: '<circle cx="50" cy="27" r="23"/><circle cx="25" cy="60" r="23"/><circle cx="75" cy="60" r="23"/><path d="M45 55C45 80 40 92 31 100H69C60 92 55 80 55 55Z"/>',
};

function pip(suit, cx, cy, size, flip = false) {
  const turn = flip ? " rotate(180)" : "";
  return `<g transform="translate(${cx} ${cy})${turn} translate(${-size / 2} ${-size / 2}) scale(${size / 100})">${shapes[suit]}</g>`;
}

// Standard pip positions: three columns and the usual row heights.
const L = 80,
  C = 125,
  R = 170;
const top = 80,
  bottom = 270,
  mid = 175;
const quarter = [80, 143, 207, 270];
const layouts = {
  2: [
    [C, top],
    [C, bottom],
  ],
  3: [
    [C, top],
    [C, mid],
    [C, bottom],
  ],
  4: [
    [L, top],
    [R, top],
    [L, bottom],
    [R, bottom],
  ],
  5: [
    [L, top],
    [R, top],
    [C, mid],
    [L, bottom],
    [R, bottom],
  ],
  6: [
    [L, top],
    [R, top],
    [L, mid],
    [R, mid],
    [L, bottom],
    [R, bottom],
  ],
  7: [
    [L, top],
    [R, top],
    [C, 127],
    [L, mid],
    [R, mid],
    [L, bottom],
    [R, bottom],
  ],
  8: [
    [L, top],
    [R, top],
    [C, 127],
    [L, mid],
    [R, mid],
    [C, 223],
    [L, bottom],
    [R, bottom],
  ],
  9: [
    ...quarter.flatMap((y) => [
      [L, y],
      [R, y],
    ]),
    [C, mid],
  ],
  10: [
    ...quarter.flatMap((y) => [
      [L, y],
      [R, y],
    ]),
    [C, 111],
    [C, 239],
  ],
};

function index(rank, suit) {
  const size = rank === "10" ? 34 : 40;
  const spacing = rank === "10" ? ' letter-spacing="-2"' : "";
  return `<g><text x="27" y="52" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${size}"${spacing}>${rank}</text>${pip(suit, 27, 76, 24)}</g>`;
}

function court(rank, suit) {
  const { color, tint } = suits[suit];
  const letter = (y, flip) =>
    `<text x="132" y="${y}" text-anchor="middle" font-family="${COURT_FONT}" font-weight="700" font-size="70"${flip ? ' transform="rotate(180 125 175)"' : ""}>${rank}</text>`;
  return [
    `<rect x="52" y="56" width="146" height="238" rx="8" fill="${tint}" stroke="${color}" stroke-width="3"/>`,
    `<rect x="60" y="64" width="130" height="222" rx="5" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.6"/>`,
    `<path d="M60 175H190" stroke="${color}" stroke-width="1.5" opacity="0.6"/>`,
    letter(150, false),
    letter(150, true),
    pip(suit, 79, 86, 26),
    pip(suit, 171, 264, 26, true),
  ].join("");
}

function face(rank, suit) {
  const { color } = suits[suit];
  let body;
  if (rank === "A") body = pip(suit, C, mid, 116);
  else if (["J", "Q", "K"].includes(rank)) body = court(rank, suit);
  else
    body = layouts[rank]
      .map(([x, y]) => pip(suit, x, y, Number(rank) >= 7 ? 40 : 46, y > mid))
      .join("");
  const name = `${rankNames[rank] ?? rank} of ${suits[suit].name}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${name}">
<title>${name}</title>
<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="16" fill="#ffffff" stroke="${EDGE}" stroke-width="3"/>
<g fill="${color}">
${index(rank, suit)}
<g transform="rotate(180 ${W / 2} ${H / 2})">${index(rank, suit)}</g>
${body}
</g>
</svg>
`;
}

const back = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="card back">
<title>card back</title>
<defs><pattern id="lattice" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H18M0 0V18" stroke="#c9d8f0" stroke-width="2" opacity="0.55"/></pattern></defs>
<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="16" fill="#ffffff" stroke="${EDGE}" stroke-width="3"/>
<rect x="16" y="16" width="${W - 32}" height="${H - 32}" rx="10" fill="#2b5ea8"/>
<rect x="16" y="16" width="${W - 32}" height="${H - 32}" rx="10" fill="url(#lattice)"/>
<rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="6" fill="none" stroke="#c9d8f0" stroke-width="3"/>
<g fill="#c9d8f0">${pip("D", W / 2, H / 2, 54)}</g>
</svg>
`;

await mkdir(out, { recursive: true });
const cards = [];
for (const suit of Object.keys(suits)) {
  for (const rank of ranks) {
    const id = `${rank}${suit}`;
    await writeFile(new URL(`${id}.svg`, out), face(rank, suit));
    cards.push({
      id,
      rank,
      suit,
      name: `${rankNames[rank] ?? rank} of ${suits[suit].name}`,
      src: `/cards/${id}.svg`,
    });
  }
}
await writeFile(new URL("back.svg", out), back);
await writeFile(
  new URL("index.json", out),
  `${JSON.stringify({ width: W, height: H, back: "/cards/back.svg", cards }, null, 2)}\n`,
);
console.log(`Wrote ${cards.length} card faces and back.svg to public/cards/.`);
