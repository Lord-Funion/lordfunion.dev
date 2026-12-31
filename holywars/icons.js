// Small inventory illustrations use the same outlines as the valley.
const drawings = {
  coal: '<path fill="#48505b" d="M2 15l5-9 8-3 7 11-5 7H6Z"/><path fill="#8996a2" d="m7 6 8-3-3 9-10 3z"/><path stroke="#bfcbd6" d="m7 7 5 5 7-2"/>',
  paper:
    '<path fill="#c2cdda" d="M3 5h16v16H3z"/><path fill="#fff6dd" d="M6 2h15v16H6z"/>',
  tomes:
    '<path fill="#b96444" d="M4 3h16v18H4z"/><path fill="#ffda87" d="M7 3v18h2V3zM11 7h7v3h-7z"/><path stroke="#ffe9bb" d="M10 17h9"/>',
  gold: '<ellipse cx="12" cy="15" rx="9" ry="5" fill="#d59336"/><path d="M3 10v5q9 7 18 0v-5" fill="#dc9331"/><ellipse cx="12" cy="10" rx="9" ry="5" fill="#ffce59"/><path d="M8 10l4-2 4 2-4 2z" fill="#efad30"/>',
  wood: '<path fill="#a76b3b" d="M2 14l11-10q8-3 9 6L11 21z"/><path d="M7 16L19 6M10 18l10-9"/><ellipse cx="7" cy="17" rx="5" ry="4" fill="#f3c082"/><path d="M6 17l2 1"/>',
  grain:
    '<path d="M5 22L16 5"/><path fill="#efb642" d="M8 18Q0 16 4 10q5 1 4 8 3-5 9-3-2 6-9 3M12 12Q5 8 10 4q4 3 2 8 3-6 9-4-2 6-9 4M15 8q-1-6 5-6 0 6-5 6"/>',
  iron: '<path fill="#967260" d="M2 16l4-9 9-4 7 12-7 6-10-1z"/><path fill="#dbc4a7" d="M5 11l10-8-3 9z"/><path d="M12 12l3 9 3-9"/>',
  steel:
    '<path fill="#b6c4c8" d="M2 14l9-9h9l2 6-10 8H2z"/><path d="M2 14h9l9-9m-9 9 1 5"/>',
  silver:
    '<circle cx="12" cy="12" r="9" fill="#bad0ce"/><circle cx="12" cy="12" r="6" fill="#eef6e6"/>',
  pages:
    '<path fill="#efd69d" d="M5 3h16l-3 18H2z"/><path d="M8 7h9m-10 4h9m-10 4h6"/>',
  shards:
    '<path fill="#63ad99" d="M12 2l8 7-3 10-7 3-6-11z"/><path fill="#c4e7c2" d="M12 2l2 8-4 12-2-12z"/>',
  watch:
    '<path d="M4 4h16v9q0 5-8 9-8-4-8-9z" fill="#b14c34"/><path stroke="#ffe5b6" stroke-width="2.3" d="M12 7v10m-4-7h8"/>',
  home: '<path fill="#fad79e" d="M5 10h14v11H5z"/><path fill="#be5030" d="M2 11L12 2l10 9z"/><path fill="#5b4b39" d="M10 21v-6h4v6"/>',
  tool: '<path fill="#a16e3e" d="M4 20L15 5l3 3L7 22z"/><path fill="#b3beb6" d="M8 6l4-5 10 8-4 5z"/>',
};
function icon(k) {
  return (
    '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#41382a" stroke-width="1.35" stroke-linejoin="round">' +
    drawings[k] +
    "</svg>"
  );
}
