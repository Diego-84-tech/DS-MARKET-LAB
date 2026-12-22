// All features share a 200x200 coordinate space. Constrain each layer to its own anchors.
let serial = 0;
export function portrait(face) {
  if (!face)
    return '<svg class="portrait" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="76" r="41" fill="#86949e"/><path fill="#86949e" d="M20 200Q21 126 100 126T180 200"/></svg>';
  const {
    Head: h,
    Skin: s,
    Eyes: e,
    Nose: n,
    Lips: l,
    Hair: a,
    Beard: b,
    Color: c,
  } = face;
  const hair = ["#392321", "#16151b", "#96412a", "#cb9053", "#b7b1ae"][c],
    skin = ["#ffddc1", "#edb48f", "#cb8b60", "#9b5c3d", "#633622"][s];
  const prefix = "portrait" + serial++ + "-";
  const grad = (name, color) =>
    '<radialGradient id="' +
    prefix +
    name +
    '" cx="40%" cy="33%" r="75%"><stop stop-color="' +
    color +
    '"/><stop offset=".55" stop-color="' +
    color +
    '"/><stop offset="1" stop-color="#301516"/></radialGradient>';
  const fill = (key) => "url(#" + prefix + key + ")";
  const chin = [
    "L148 113Q145 139 115 158Q100 165 85 158Q55 139 52 113",
    "Q158 156 100 158Q42 156 49 90",
    "L149 131Q146 144 119 157H81Q54 144 51 131L49 90",
    "Q145 132 109 161Q100 167 91 161Q55 132 49 90",
    "L145 125Q130 170 100 170Q70 170 55 125L49 90",
  ][h];
  const eye = (
    flip,
  ) => `<g transform="translate(${flip ? 121 : 79} 90) scale(${flip ? -1 : 1} 1) rotate(${[4, 0, 2, 12, -5, 6][e]})">
<path d="M-18 -9Q-4 -20 13 -10L16 3Q13 -11 -18 -3" fill="#401719" opacity=".19"/>
<path d="M-15 -6 Q-4 -13 10 -5" stroke="#521e1c" fill="none" opacity=".35"/>
<path d="M-18 -10 Q-14 -20 11 -15L13 -10 Q-10 -16 -18 -10" fill="${hair}"/>
<g transform="scale(${[1, 0.9, 1, 1.05, 1.13, 0.91][e]} ${[1, 1.25, 0.72, 1, 1, 0.85][e]})">
<path d="M-14 0Q-2 -10 12 1Q0 10 -14 0" fill="#fff6eb"/>
<circle r="5" fill="#593421"/><circle r="3.5" fill="#201413"/><circle cx="-1" cy="-2" r="1.5" fill="white"/>
<path d="M-16 -2Q-3 -10 12 1Q-2 -5 -13 1" fill="#351d1a"/><path d="M-12 6Q-5 10 6 7" fill="none" stroke="#452021" opacity=".24"/></g></g>`;
  const top = [
    "",
    "M47 91L42 53Q40 16 96 15Q155 10 157 60L151 92L139 60Q110 54 82 59L59 55Z",
    "M46 155Q20 111 39 64Q32 19 90 13Q158 1 161 79L170 149Q143 137 141 93Q110 60 116 42Q51 82 46 155",
    "M47 92L41 50Q28 12 70 13Q111 -10 156 33L151 94L139 56Q84 36 61 66Z",
    "M48 96Q7 30 76 17Q117 -5 151 30Q172 45 151 88L135 48Q96 75 59 69Z",
    "M48 93Q20 80 31 55Q17 33 46 29Q49 5 80 11Q99 -6 119 12Q151 4 156 32Q185 42 165 68L151 92Q141 47 115 58Q100 65 80 55Q57 53 48 93",
    "M34 149Q6 9 96 12Q187 0 163 150L143 137L145 62L106 57L101 42L98 58L57 66L56 140Z",
    "M43 89Q32 16 78 22Q83 -9 118 5L129 23Q169 27 152 93Q135 53 92 50Q63 47 43 89",
  ][a];
  return `<svg class="portrait" aria-hidden="true" viewBox="0 0 200 200"><defs>${grad("skin", skin)}${grad("hair", hair)}</defs>
${[2, 6].includes(a) ? '<rect x="32" y="54" width="136" height="139" rx="40" fill="' + hair + '"/>' : ""}
<path d="M65 151L18 171L0 200H200L182 171L135 151Z" fill="#116750"/><path d="M51 160L78 200H122L149 160L129 147H71Z" fill="#0a3031"/>
<path d="M73 132L71 161Q100 205 129 161L127 132" fill="${skin}"/><path d="M73 132L71 161L116 177L128 152" fill="#361215" opacity=".32"/>
<g transform="translate(100 0) scale(${[1, 1.07, 1.03, 1.04, 0.91][h]} 1) translate(-100 0)">
<ellipse cx="49" cy="100" rx="10" ry="17" fill="${skin}"/><ellipse cx="151" cy="100" rx="10" ry="17" fill="${skin}"/>
<path d="M49 90Q41 24 100 23Q159 24 151 90${chin}Z" fill="${fill("skin")}"/>
<path d="M56 99 Q65 106 85 106L62 121Z M144 99 Q135 106 115 106L138 121Z" fill="#ffdcc0" opacity=".18"/>
<path d="M60 120L79 114L66 131ZM140 120L121 114L134 131Z" fill="#582322" opacity=".15"/>
<path d="M86 141 Q99 145 114 141 Q101 151 86 141" fill="#522023" opacity=".18"/>
<path d="M81 65 Q86 39 118 49Q92 53 81 65" fill="#ffe2c0" opacity=".15"/>
${eye(false)}${eye(true)}
<g transform="translate(100 112) scale(${[1, 1.35, 0.82, 1, 0.68, 1.15][n]} ${[1, 0.95, 0.7, 1.3, 1, 0.82][n]})"><path d="M-4 -25L-11 0Q-5 7 0 6Q9 6 11 0L5 -20L5 0L-5 0Z" fill="#572121" opacity=".25"/><path d="M-10 2Q-6 0 -3 4M3 4Q6 0 10 2" fill="none" stroke="#61332a" stroke-width="2"/><path d="M0 -18L-2 -4L3 -3" stroke="#fff" stroke-width="2" opacity=".24" fill="none"/></g>
${b === 1 || b === 4 ? '<path d="M51 102Q68 155 100 143Q132 155 149 102Q141 151 100 165Q59 151 51 102" fill="' + hair + '" opacity="' + (b === 1 ? 0.33 : 0.95) + '"/>' : ""}
<g transform="translate(100 131) scale(${[1, 1, 0.88, 1.1, 0.88, 1.22][l]} ${[1, 1.5, 0.55, 1, 1.2, 1.1][l]})"><path d="M-18 -1Q-5 -6 0 -3Q5 -6 18 -1Q0 15 -18 -1" fill="#963e3c" opacity=".73"/><path d="${l === 3 || l === 5 ? "M-19 -4Q0 13 19 -4Q0 2 -19 -4" : "M-17 -1Q0 2 17 -1"}" stroke="#662725" fill="#fff7ed"/></g>
${b >= 2 ? '<path d="M77 131Q86 118 99 121L98 125Q91 125 77 131M101 121Q116 118 123 131Q110 125 102 125Z" fill="' + hair + '"/>' : ""}
${b === 2 ? '<path d="M84 142Q92 150 96 141L104 141Q108 150 116 142L111 159Q100 168 89 159Z" fill="' + hair + '"/>' : ""}
${top ? '<path d="' + top + '" fill="' + fill("hair") + '"/><path d="M54 45Q65 27 108 24Q73 32 54 45 M57 52Q76 32 117 29Q80 37 57 52 M65 53Q104 48 130 28Q115 45 65 53 M126 33Q147 41 148 58Q138 39 126 33" fill="white" opacity=".17"/>' : ""}</g></svg>`;
}
