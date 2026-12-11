/* Hand-drawn product illustrations (SVG), one per catalogue item.
   They are shown until a shop uploads its own photo. Unknown items fall back to their category's picture. */

const ART_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="gTerra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ee9f7d"/><stop offset="1" stop-color="#c25738"/></linearGradient>
  <linearGradient id="gBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86b8f7"/><stop offset="1" stop-color="#3a6bd0"/></linearGradient>
  <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdc70"/><stop offset="1" stop-color="#e99a12"/></linearGradient>
  <linearGradient id="gBrass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b88a2e"/><stop offset=".45" stop-color="#fbe3a0"/><stop offset="1" stop-color="#a97a22"/></linearGradient>
  <linearGradient id="gGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdcae"/><stop offset="1" stop-color="#2c9560"/></linearGradient>
  <linearGradient id="gWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6b77c"/><stop offset="1" stop-color="#a5652d"/></linearGradient>
  <linearGradient id="gDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6688"/><stop offset="1" stop-color="#1d2440"/></linearGradient>
  <linearGradient id="gPurple" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8abf7"/><stop offset="1" stop-color="#6552d6"/></linearGradient>
  <linearGradient id="gCream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbf1"/><stop offset="1" stop-color="#e8d3a2"/></linearGradient>
  <linearGradient id="gRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f68f79"/><stop offset="1" stop-color="#c4382a"/></linearGradient>
  <linearGradient id="gMaroon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dc5d72"/><stop offset="1" stop-color="#8a1e37"/></linearGradient>
  <linearGradient id="gMustard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8c455"/><stop offset="1" stop-color="#d98a26"/></linearGradient>
  <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9dcff"/><stop offset="1" stop-color="#eef7ff"/></linearGradient>
  <linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></linearGradient>
  <linearGradient id="gOrange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffaa72"/><stop offset="1" stop-color="#f4571f"/></linearGradient>
  <radialGradient id="gGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff1b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff1b0" stop-opacity="0"/></radialGradient>
</defs></svg>`;

const SH = '<ellipse cx="120" cy="215" rx="68" ry="9" fill="#1c2233" opacity=".14"/>';
const range = (a, b, s) => { const out = []; for (let i = a; i <= b; i += s) out.push(i); return out; };

const ART = {
"Handmade Clay Pot": `${SH}
  <path d="M72 100 C56 142 68 188 96 200 C113 206 127 206 144 200 C172 188 184 142 168 100 Z" fill="url(#gTerra)"/>
  <ellipse cx="120" cy="100" rx="50" ry="13" fill="#d56a4c"/><ellipse cx="120" cy="102" rx="42" ry="8" fill="#6b2a1a"/>
  <path d="M68 140 Q120 160 172 140" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>
  <path d="M70 152 Q120 172 170 152" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
  <g fill="#ffd96b">${range(84, 156, 18).map(x => `<circle cx="${x}" cy="${160 + (x === 120 ? 4 : x === 102 || x === 138 ? 3 : 0)}" r="3.2"/>`).join("")}</g>
  <path d="M82 114 C73 144 80 174 95 190" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="7" stroke-linecap="round"/>`,

"Bamboo Basket": `${SH}
  <path d="M62 114 L178 114 L164 198 C140 207 100 207 76 198 Z" fill="url(#gWood)"/>
  <g stroke="#7d4c1b" stroke-opacity=".4" stroke-width="3" fill="none">
    <path d="M65 134 H175"/><path d="M68 154 H172"/><path d="M71 174 H169"/>
    ${range(84, 160, 19).map(x => `<path d="M${x} 114 L${x - 4} 200"/>`).join("")}
  </g>
  <rect x="56" y="106" width="128" height="14" rx="7" fill="#a5672b"/>
  <path d="M70 110 C70 24 170 24 170 110" fill="none" stroke="#9a5f24" stroke-width="9" stroke-linecap="round"/>
  <path d="M74 106 C76 40 164 40 166 106" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="3" stroke-linecap="round"/>`,

"Terracotta Planter": `${SH}
  <g fill="url(#gGreen)">
    <ellipse cx="120" cy="86" rx="13" ry="40"/>
    <ellipse cx="94" cy="100" rx="11" ry="32" transform="rotate(-38 94 100)"/>
    <ellipse cx="146" cy="100" rx="11" ry="32" transform="rotate(38 146 100)"/>
    <ellipse cx="104" cy="82" rx="9" ry="28" transform="rotate(-16 104 82)" opacity=".92"/>
    <ellipse cx="136" cy="82" rx="9" ry="28" transform="rotate(16 136 82)" opacity=".92"/>
  </g>
  <path d="M120 130 V60 M120 120 L96 92 M120 120 L144 92" stroke="#1f7a4a" stroke-opacity=".5" stroke-width="2" fill="none"/>
  <path d="M80 142 L160 142 L150 200 C135 207 105 207 90 200 Z" fill="url(#gTerra)"/>
  <rect x="73" y="132" width="94" height="16" rx="6" fill="#cf6446"/>
  <path d="M86 156 H154" stroke="#fff" stroke-opacity=".4" stroke-width="3"/>
  <path d="M88 150 L96 194" stroke="#fff" stroke-opacity=".22" stroke-width="6" stroke-linecap="round"/>`,

"Hand-painted Wall Plate": `<ellipse cx="120" cy="218" rx="60" ry="7" fill="#1c2233" opacity=".1"/>
  <circle cx="120" cy="116" r="88" fill="#fff"/><circle cx="120" cy="116" r="88" fill="none" stroke="#e2e6f0" stroke-width="3"/>
  <circle cx="120" cy="116" r="74" fill="url(#gBlue)"/>
  <g fill="#ffd96b">${range(0, 330, 30).map(a => `<circle cx="${120 + 64 * Math.cos(a * Math.PI / 180)}" cy="${116 + 64 * Math.sin(a * Math.PI / 180)}" r="4.2"/>`).join("")}</g>
  <circle cx="120" cy="116" r="54" fill="#fff8ea"/>
  <g fill="#e9805e">${range(0, 315, 45).map(a => `<ellipse cx="120" cy="${116 - 29}" rx="9" ry="17" transform="rotate(${a} 120 116)"/>`).join("")}</g>
  <g fill="#2c9560" opacity=".9">${range(22, 337, 45).map(a => `<ellipse cx="120" cy="${116 - 41}" rx="4" ry="9" transform="rotate(${a} 120 116)"/>`).join("")}</g>
  <circle cx="120" cy="116" r="14" fill="url(#gGold)"/><circle cx="120" cy="116" r="6" fill="#c2521f"/>`,

"Cotton Kurta": `${SH}
  <path d="M88 50 L108 42 Q120 58 132 42 L152 50 L198 96 L176 118 L160 100 L164 200 C140 207 100 207 76 200 L80 100 L64 118 L42 96 Z" fill="url(#gBlue)"/>
  <path d="M108 42 Q120 58 132 42 L128 40 Q120 52 112 40 Z" fill="#fff" opacity=".85"/>
  <path d="M120 54 V116" stroke="#fff" stroke-opacity=".7" stroke-width="2.5"/>
  <g fill="#fff">${[70, 86, 102].map(y => `<circle cx="120" cy="${y}" r="2.8"/>`).join("")}</g>
  <path d="M66 120 L80 100 M174 120 L160 100" stroke="#2c58b8" stroke-opacity=".5" stroke-width="2"/>
  <path d="M77 184 H163" stroke="#ffd96b" stroke-width="4" stroke-dasharray="2 6" stroke-linecap="round"/>
  <path d="M96 60 C90 110 94 160 92 196" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="8" stroke-linecap="round"/>`,

"Handloom Saree": `${SH}
  <rect x="54" y="66" width="132" height="134" rx="10" fill="url(#gMaroon)"/>
  <rect x="54" y="66" width="132" height="16" rx="6" fill="url(#gGold)"/><rect x="54" y="184" width="132" height="16" rx="6" fill="url(#gGold)"/>
  <g fill="#ffe9a8">${range(66, 174, 12).map(x => `<circle cx="${x}" cy="74" r="2.6"/><circle cx="${x}" cy="192" r="2.6"/>`).join("")}</g>
  <path d="M54 118 Q120 152 186 116 L186 144 Q120 182 54 146 Z" fill="#fff" opacity=".13"/>
  <g stroke="url(#gGold)" stroke-width="3" opacity=".85">${range(80, 160, 20).map(x => `<path d="M${x} 90 V176" stroke="#f3cd6a" stroke-dasharray="1 7" stroke-linecap="round"/>`).join("")}</g>
  <g fill="#f3cd6a">${[[96, 130], [144, 130], [120, 108], [120, 152]].map(([x, y]) => `<path d="M${x} ${y - 8} L${x + 6} ${y} L${x} ${y + 8} L${x - 6} ${y} Z"/>`).join("")}</g>`,

"Silk Scarf": `${SH}
  <path d="M42 76 C78 34 112 116 150 70 C168 48 188 60 198 72 L192 156 C156 124 128 196 78 158 C62 146 52 152 42 160 Z" fill="url(#gOrange)"/>
  <path d="M46 98 C80 58 112 138 150 92 C168 70 186 80 196 92" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="5"/>
  <path d="M44 122 C78 84 112 160 150 116 C168 94 186 104 195 114" fill="none" stroke="#ffd96b" stroke-opacity=".8" stroke-width="4"/>
  <path d="M43 146 C76 110 110 184 150 140 C168 118 186 128 194 136" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>
  <g stroke="#e0501c" stroke-width="2.5" stroke-linecap="round">${range(50, 190, 10).slice(0, 14).map(x => `<path d="M${x} ${x < 120 ? 160 : 156} l-1 14" opacity=".0"/>`).join("")}</g>`,

"Woollen Cap": `${SH}
  <path d="M60 148 C58 70 90 62 120 62 C150 62 182 70 180 148 Z" fill="url(#gMustard)"/>
  <g stroke="#b9701a" stroke-opacity=".4" stroke-width="3" fill="none">${range(84, 156, 18).map(x => `<path d="M${x} 150 C${x - 2 + (x - 120) / 10} 110 ${x + (x - 120) / 8} 82 ${120 + (x - 120) * .35} 66"/>`).join("")}</g>
  <rect x="52" y="136" width="136" height="38" rx="13" fill="#d98b25"/>
  <g stroke="#a8620f" stroke-opacity=".45" stroke-width="3">${range(64, 176, 12).map(x => `<path d="M${x} 140 V170"/>`).join("")}</g>
  <circle cx="120" cy="58" r="19" fill="#fff6e4"/><g fill="#eadcc0">${[[112, 52], [126, 56], [118, 66], [128, 48], [108, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join("")}</g>
  <path d="M74 130 C76 96 92 80 108 72" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="6" stroke-linecap="round"/>`,

"Organic Honey 500g": `${SH}
  <rect x="68" y="82" width="104" height="120" rx="24" fill="url(#gGold)"/>
  <rect x="68" y="82" width="104" height="120" rx="24" fill="url(#gGlass)" opacity=".5"/>
  <path d="M68 96 Q120 112 172 96 L172 104 Q120 122 68 104 Z" fill="#b8650b" opacity=".35"/>
  <rect x="78" y="58" width="84" height="28" rx="9" fill="#74421d"/><rect x="78" y="58" width="84" height="8" rx="4" fill="#fff" opacity=".18"/>
  <path d="M96 86 C96 104 104 108 104 94 C104 104 114 106 114 92" fill="#e48a10" opacity=".8"/>
  <rect x="80" y="122" width="80" height="52" rx="9" fill="#fff8ea"/>
  <path d="M120 130 l8 5 v9 l-8 5 l-8 -5 v-9 z" fill="#e99a12"/>
  <rect x="94" y="156" width="52" height="4" rx="2" fill="#c9b78e"/><rect x="102" y="164" width="36" height="4" rx="2" fill="#dccfae"/>
  <path d="M78 98 C74 130 76 170 82 190" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/>`,

"Cold-Pressed Coconut Oil": `${SH}
  <rect x="102" y="46" width="36" height="30" rx="7" fill="url(#gGreen)"/><rect x="98" y="72" width="44" height="12" rx="5" fill="#237a4b"/>
  <path d="M82 96 C82 82 100 82 100 82 H140 C140 82 158 82 158 96 V186 C158 200 146 204 120 204 C94 204 82 200 82 186 Z" fill="url(#gCream)"/>
  <path d="M82 138 H158 V186 C158 200 146 204 120 204 C94 204 82 200 82 186 Z" fill="url(#gGold)" opacity=".75"/>
  <path d="M82 96 C82 82 100 82 100 82 H140 C140 82 158 82 158 96 V186 C158 200 146 204 120 204 C94 204 82 200 82 186 Z" fill="url(#gGlass)" opacity=".45"/>
  <rect x="90" y="108" width="60" height="50" rx="9" fill="#fff"/>
  <circle cx="120" cy="130" r="14" fill="#7a4a24"/><path d="M106 130 a14 14 0 0 0 28 0 z" fill="#fff"/>
  <rect x="100" y="148" width="40" height="3.5" rx="1.7" fill="#b9d8c4"/>
  <path d="M88 98 C86 130 88 172 94 192" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>`,

"Mango Pickle": `${SH}
  <rect x="68" y="84" width="104" height="118" rx="22" fill="#fff" opacity=".5"/>
  <rect x="68" y="84" width="104" height="118" rx="22" fill="url(#gOrange)"/>
  <g fill="#ffcf5a">${[[92, 150], [118, 168], [146, 148], [100, 182], [136, 182], [120, 130]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="9" transform="rotate(${i * 31 - 40} ${x} ${y})"/>`).join("")}</g>
  <g fill="#d63e20" opacity=".6">${[[96, 150], [122, 168], [148, 150], [104, 183], [132, 181]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4"/>`).join("")}</g>
  <path d="M64 70 H176 L170 88 H70 Z" fill="#c8342a"/><path d="M64 70 q10 -6 20 0 q10 -6 20 0 q10 -6 20 0 q10 -6 20 0 q10 -6 20 0 q10 -6 12 0" fill="#c8342a"/>
  <path d="M70 88 H170" stroke="#e4c27a" stroke-width="4" stroke-dasharray="3 3"/>
  <rect x="82" y="112" width="76" height="20" rx="6" fill="#fff8ea"/><rect x="92" y="119" width="56" height="5" rx="2.5" fill="#d9c08a"/>
  <path d="M78 98 C74 130 76 170 82 192" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/>`,

"Basmati Rice 5kg": `${SH}
  <rect x="88" y="52" width="64" height="22" rx="8" fill="#c9a965"/>
  <path d="M68 70 H172 L184 198 C150 208 90 208 56 198 Z" fill="url(#gCream)"/>
  <g stroke="#b99a58" stroke-opacity=".35" stroke-width="2">${range(76, 176, 12).map(x => `<path d="M${x} 78 L${x + (x - 120) * .12} 200"/>`).join("")}</g>
  <rect x="80" y="102" width="80" height="70" rx="8" fill="#fff"/><rect x="80" y="102" width="80" height="18" rx="8" fill="#c8342a"/>
  <text x="120" y="152" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="800" font-size="24" fill="#1c2233">5 KG</text>
  <path d="M96 163 H144" stroke="#c9b78e" stroke-width="3" stroke-linecap="round"/>
  <path d="M96 78 C100 94 108 94 112 78 M132 78 C136 94 144 94 148 78" stroke="#a98a46" stroke-width="3" fill="none"/>`,

"Bluetooth Speaker": `${SH}
  <rect x="48" y="86" width="144" height="100" rx="46" fill="url(#gDark)"/>
  <rect x="58" y="96" width="124" height="80" rx="36" fill="#262e4d"/>
  <g fill="#8d97bb" opacity=".55">${range(0, 6, 1).map(r => range(0, 11, 1).map(c => `<circle cx="${72 + c * 9.6}" cy="${108 + r * 9.4}" r="2.1"/>`).join("")).join("")}</g>
  <rect x="104" y="72" width="32" height="14" rx="7" fill="url(#gPurple)"/>
  <circle cx="190" cy="136" r="5" fill="#1d2440"/><circle cx="50" cy="136" r="5" fill="#1d2440"/>
  <circle cx="120" cy="180" r="3.4" fill="#ffd96b"/>
  <path d="M66 100 C100 90 150 90 178 100" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>`,

"Power Bank 10000mAh": `${SH}
  <rect x="72" y="46" width="96" height="156" rx="20" fill="url(#gBlue)"/>
  <rect x="72" y="46" width="96" height="156" rx="20" fill="url(#gGlass)" opacity=".18"/>
  <rect x="86" y="62" width="68" height="28" rx="8" fill="#14204a"/>
  <g fill="#6fe39c">${[0, 1, 2, 3].map(i => `<rect x="${94 + i * 15}" y="70" width="10" height="12" rx="3" opacity="${i < 3 ? 1 : .35}"/>`).join("")}</g>
  <text x="120" y="130" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="800" font-size="19" fill="#fff">10000</text>
  <text x="120" y="148" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="700" font-size="11" fill="#d6e4ff" letter-spacing="2">mAh</text>
  <rect x="100" y="178" width="40" height="10" rx="5" fill="#14204a"/><rect x="108" y="181" width="24" height="4" rx="2" fill="#7f8fbf"/>
  <path d="M80 60 C78 100 80 150 84 190" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>`,

"Wired Earphones": `${SH}
  <path d="M92 108 C86 150 118 150 120 188 M148 108 C154 150 122 150 120 188" fill="none" stroke="#2b3352" stroke-width="4.5" stroke-linecap="round"/>
  <rect x="112" y="182" width="16" height="26" rx="5" fill="url(#gDark)"/><rect x="116" y="170" width="8" height="14" rx="3" fill="#cfd6ea"/>
  <g>${[92, 148].map(x => `<rect x="${x - 6}" y="92" width="12" height="30" rx="6" fill="#e9edf8"/><circle cx="${x}" cy="76" r="24" fill="#fff"/><circle cx="${x}" cy="76" r="24" fill="none" stroke="#d3daf0" stroke-width="3"/><circle cx="${x}" cy="76" r="14" fill="url(#gPurple)"/><circle cx="${x - 4}" cy="71" r="4" fill="#fff" opacity=".55"/>`).join("")}</g>`,

"Phone Stand": `${SH}
  <path d="M82 202 L106 148 H134 L158 202 Z" fill="url(#gDark)"/>
  <rect x="68" y="196" width="104" height="14" rx="7" fill="#1d2440"/>
  <g transform="rotate(-9 120 120)"><rect x="86" y="50" width="68" height="124" rx="13" fill="#161c36"/><rect x="91" y="58" width="58" height="108" rx="9" fill="url(#gSky)"/>
  <rect x="108" y="53" width="24" height="4" rx="2" fill="#3b4468"/>
  <circle cx="120" cy="96" r="13" fill="#ffd96b"/><path d="M91 150 L111 120 L127 142 L137 130 L149 150 V166 H91 Z" fill="#3aa56d"/></g>
  <path d="M96 190 L110 158" stroke="#fff" stroke-opacity=".25" stroke-width="4" stroke-linecap="round"/>`,

"Wooden Wall Clock": `<ellipse cx="120" cy="220" rx="50" ry="6" fill="#1c2233" opacity=".08"/>
  <circle cx="120" cy="118" r="88" fill="url(#gWood)"/><circle cx="120" cy="118" r="76" fill="#fff8ea"/>
  <circle cx="120" cy="118" r="76" fill="none" stroke="#7d4c1b" stroke-opacity=".25" stroke-width="2"/>
  ${range(0, 11, 1).map(i => { const a = i * 30 * Math.PI / 180, big = i % 3 === 0; return `<path d="M${120 + Math.sin(a) * (big ? 56 : 62)} ${118 - Math.cos(a) * (big ? 56 : 62)} L${120 + Math.sin(a) * 68} ${118 - Math.cos(a) * 68}" stroke="#3b2a1a" stroke-width="${big ? 4 : 2.2}" stroke-linecap="round"/>`; }).join("")}
  <path d="M120 118 V66" stroke="#2b1f14" stroke-width="5.5" stroke-linecap="round"/><path d="M120 118 L152 134" stroke="#2b1f14" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M120 118 L98 150" stroke="#d3431f" stroke-width="2" stroke-linecap="round"/><circle cx="120" cy="118" r="6" fill="#2b1f14"/><circle cx="120" cy="118" r="2.4" fill="#d3431f"/>
  <path d="M52 92 C60 62 88 42 118 40" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="5" stroke-linecap="round"/>`,

"Brass Table Lamp": `${SH}
  <ellipse cx="120" cy="104" rx="92" ry="62" fill="url(#gGlow)"/>
  <path d="M84 54 H156 L176 116 H64 Z" fill="url(#gCream)"/>
  <path d="M84 54 H156 L176 116 H64 Z" fill="#ffe9a6" opacity=".35"/>
  <path d="M96 56 L86 114 M120 56 V114 M144 56 L154 114" stroke="#d9c089" stroke-opacity=".5" stroke-width="2"/>
  <rect x="112" y="116" width="16" height="66" rx="6" fill="url(#gBrass)"/><ellipse cx="120" cy="150" rx="12" ry="7" fill="url(#gBrass)"/>
  <path d="M82 202 C82 184 98 178 120 178 C142 178 158 184 158 202 Z" fill="url(#gBrass)"/>
  <rect x="76" y="198" width="88" height="10" rx="5" fill="#a97a22"/>`,

"Cushion Cover Set": `${SH}
  <g transform="rotate(8 108 112)"><rect x="52" y="58" width="104" height="104" rx="20" fill="url(#gGreen)"/>
  <g fill="#fff" opacity=".4">${range(0, 3, 1).map(r => range(0, 3, 1).map(c => `<circle cx="${72 + c * 22}" cy="${78 + r * 22}" r="4"/>`).join("")).join("")}</g>
  <rect x="52" y="58" width="104" height="104" rx="20" fill="none" stroke="#1f7a4a" stroke-opacity=".4" stroke-width="3"/></g>
  <g transform="rotate(-7 144 142)"><rect x="90" y="92" width="104" height="104" rx="20" fill="url(#gOrange)"/>
  <g fill="#fff" opacity=".55">${range(0, 3, 1).map(r => range(0, 3, 1).map(c => `<path d="M${110 + c * 22} ${106 + r * 22 - 8} L${110 + c * 22 + 7} ${106 + r * 22} L${110 + c * 22} ${106 + r * 22 + 8} L${110 + c * 22 - 7} ${106 + r * 22} Z"/>`).join("")).join("")}</g>
  <rect x="90" y="92" width="104" height="104" rx="20" fill="none" stroke="#c4421a" stroke-opacity=".4" stroke-width="3"/></g>`,

"Wooden Photo Frame": `${SH}
  <rect x="52" y="44" width="136" height="158" rx="8" fill="url(#gWood)"/>
  <rect x="70" y="62" width="100" height="122" fill="#fff8ea"/><rect x="78" y="70" width="84" height="106" fill="url(#gSky)"/>
  <circle cx="136" cy="98" r="11" fill="#ffd96b"/>
  <path d="M78 176 V146 L104 114 L124 140 L140 124 L162 152 V176 Z" fill="#3aa56d"/><path d="M104 114 L124 140 L112 150 Z" fill="#2c8758"/>
  <path d="M58 52 H182" stroke="#fff" stroke-opacity=".25" stroke-width="3"/><path d="M60 54 V196" stroke="#fff" stroke-opacity=".15" stroke-width="3"/>`,

"Bike Repair Service": `<ellipse cx="120" cy="206" rx="86" ry="8" fill="#1c2233" opacity=".12"/>
  <g fill="none" stroke="#1d2440" stroke-width="7"><circle cx="60" cy="152" r="40"/><circle cx="180" cy="152" r="40"/></g>
  <g stroke="#9aa5c9" stroke-width="1.6">${range(0, 330, 30).map(a => `<path d="M60 152 L${60 + 38 * Math.cos(a * Math.PI / 180)} ${152 + 38 * Math.sin(a * Math.PI / 180)}"/><path d="M180 152 L${180 + 38 * Math.cos(a * Math.PI / 180)} ${152 + 38 * Math.sin(a * Math.PI / 180)}"/>`).join("")}</g>
  <path d="M60 152 L104 152 L138 96 L96 96 Z M104 152 L96 96 M138 96 L180 152" fill="none" stroke="url(#gOrange)" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M138 96 L146 78 H168" stroke="#1d2440" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="82" y="82" width="26" height="9" rx="4.5" fill="#1d2440"/>
  <circle cx="104" cy="152" r="9" fill="#1d2440"/><circle cx="104" cy="152" r="3.5" fill="#9aa5c9"/>
  <g transform="translate(176 52) rotate(35)"><rect x="-4" y="-2" width="8" height="46" rx="4" fill="#c8cfe6"/><circle cx="0" cy="-8" r="13" fill="#c8cfe6"/><rect x="-5" y="-22" width="10" height="16" fill="#fff"/></g>`,

"Tailoring Service": `${SH}
  <rect x="62" y="64" width="56" height="102" rx="8" fill="url(#gRed)"/><rect x="56" y="58" width="68" height="12" rx="5" fill="#e9d9b5"/><rect x="56" y="160" width="68" height="12" rx="5" fill="#e9d9b5"/>
  <g stroke="#fff" stroke-opacity=".35" stroke-width="2">${range(76, 156, 8).map(y => `<path d="M62 ${y} H118"/>`).join("")}</g>
  <path d="M118 120 C150 124 160 150 150 174 C146 184 160 188 176 182" fill="none" stroke="#c4382a" stroke-width="3" stroke-linecap="round"/>
  <g transform="translate(156 52) rotate(18)"><rect x="-2.5" y="0" width="5" height="78" rx="2.5" fill="#cfd6ea"/><ellipse cx="0" cy="12" rx="2" ry="6" fill="#707aa0"/></g>
  <path d="M60 196 C90 178 130 214 180 190" fill="none" stroke="#ffd96b" stroke-width="16" stroke-linecap="round"/>
  <path d="M60 196 C90 178 130 214 180 190" fill="none" stroke="#c98a14" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/>`,

"Laptop Repair": `${SH}
  <rect x="64" y="62" width="112" height="86" rx="9" fill="#1d2440"/><rect x="71" y="69" width="98" height="72" rx="5" fill="url(#gSky)"/>
  <path d="M120 82 v8 M120 120 v8 M96 105 h8 M136 105 h8" stroke="#3a6bd0" stroke-width="3" stroke-linecap="round"/>
  <circle cx="120" cy="105" r="14" fill="none" stroke="#3a6bd0" stroke-width="4"/><circle cx="120" cy="105" r="5" fill="#3a6bd0"/>
  <path d="M44 156 H196 L184 178 H56 Z" fill="url(#gDark)"/><rect x="104" y="160" width="32" height="5" rx="2.5" fill="#8d97bb" opacity=".6"/>
  <g transform="translate(182 70) rotate(28)"><rect x="-5" y="40" width="10" height="38" rx="5" fill="url(#gOrange)"/><rect x="-2" y="0" width="4" height="42" fill="#c8cfe6"/><rect x="-4" y="0" width="8" height="5" fill="#9aa5c9"/></g>`,

"Home Cleaning": `${SH}
  <path d="M64 100 H146 L136 192 C124 200 86 200 74 192 Z" fill="url(#gBlue)"/>
  <ellipse cx="105" cy="100" rx="41" ry="9" fill="#9fcaff"/><ellipse cx="105" cy="101" rx="34" ry="6" fill="#5b92e6"/>
  <path d="M62 94 C62 52 148 52 148 94" fill="none" stroke="#8892b4" stroke-width="5" stroke-linecap="round"/>
  <path d="M78 122 H132" stroke="#fff" stroke-opacity=".45" stroke-width="3"/>
  <rect x="154" y="104" width="38" height="92" rx="11" fill="url(#gGreen)"/><rect x="162" y="86" width="22" height="22" rx="5" fill="#e9edf8"/>
  <path d="M176 92 H204 L210 84 M204 92 V100" stroke="#e9edf8" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="160" y="130" width="26" height="26" rx="6" fill="#fff" opacity=".85"/>
  <g fill="#ffd96b">${[[58, 62, 9], [196, 56, 7], [38, 126, 6]].map(([x, y, s]) => `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z"/>`).join("")}</g>`
};

/* A category with no matching drawing uses one of these. */
const CATEGORY_ART = { "Handicrafts": "Handmade Clay Pot", "Apparel": "Cotton Kurta", "Groceries": "Organic Honey 500g",
                       "Electronics": "Bluetooth Speaker", "Home & Decor": "Brass Table Lamp", "Services": "Bike Repair Service" };

/* An <svg> element for a product (never uses user text as markup: the art strings above are fixed). */
function productArt(name, category) {
  if (!document.getElementById("artDefs")) {
    const holder = document.createElement("div");
    holder.id = "artDefs";
    holder.innerHTML = ART_DEFS;
    document.body.prepend(holder);
  }
  const markup = ART[name] || ART[CATEGORY_ART[category]] || ART["Handmade Clay Pot"];
  const wrap = document.createElement("span");
  wrap.className = "art";
  wrap.innerHTML = '<svg viewBox="0 0 240 240" role="img" aria-hidden="true" focusable="false">' + markup + "</svg>";
  return wrap;
}

/* A friendly shop-front illustration for the "open your shop" banners. */
function storefrontSvg() {
  const awning = range(0, 7, 1).map(i => {
    const x = 30 + i * 37.5;
    return `<path d="M${x} 70 h37.5 v28 a18.75 18.75 0 0 1 -37.5 0 z" fill="${i % 2 ? "#fff" : "#ff6b35"}"/>`;
  }).join("");
  const jars = (x, y) => `<rect x="${x}" y="${y + 38}" width="76" height="3" rx="1.5" fill="#b9c4dd"/><rect x="${x}" y="${y + 6}" width="76" height="3" rx="1.5" fill="#b9c4dd"/>
    <rect x="${x + 6}" y="${y + 14}" width="14" height="24" rx="4" fill="#e99a12"/><rect x="${x + 26}" y="${y + 20}" width="14" height="18" rx="4" fill="#3a6bd0"/>
    <rect x="${x + 46}" y="${y + 12}" width="14" height="26" rx="4" fill="#c4382a"/><circle cx="${x + 18}" cy="${y + 28}" r="0" /><rect x="${x + 64}" y="${y + 24}" width="8" height="14" rx="3" fill="#2c9560"/>`;
  return `<svg viewBox="0 0 360 300" role="img" aria-hidden="true" focusable="false">
    <ellipse cx="180" cy="286" rx="150" ry="9" fill="#000" opacity=".2"/>
    <rect x="46" y="100" width="268" height="182" rx="6" fill="#fff8ea"/><rect x="46" y="100" width="268" height="182" rx="6" fill="url(#gCream)" opacity=".7"/>
    ${awning}<rect x="30" y="64" width="300" height="8" rx="4" fill="#d9480f"/>
    <rect x="116" y="22" width="128" height="40" rx="9" fill="#101c3d"/>
    <text x="180" y="48" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="800" font-size="17" fill="#fff" letter-spacing="1">YOUR SHOP</text>
    <rect x="64" y="136" width="94" height="86" rx="7" fill="url(#gSky)"/><rect x="64" y="136" width="94" height="86" rx="7" fill="none" stroke="#a8672f" stroke-width="5"/>
    <rect x="202" y="136" width="94" height="86" rx="7" fill="url(#gSky)"/><rect x="202" y="136" width="94" height="86" rx="7" fill="none" stroke="#a8672f" stroke-width="5"/>
    ${jars(73, 150)}${jars(211, 150)}
    <rect x="152" y="152" width="56" height="130" rx="5" fill="url(#gWood)"/><rect x="161" y="162" width="38" height="58" rx="3" fill="url(#gSky)" opacity=".9"/>
    <circle cx="198" cy="236" r="3.5" fill="#fbe3a0"/>
    <rect x="164" y="244" width="32" height="15" rx="3" fill="#2c9560"/><text x="180" y="255" text-anchor="middle" font-family="Plus Jakarta Sans, Inter, sans-serif" font-weight="800" font-size="9" fill="#fff" letter-spacing=".5">OPEN</text>
    <g><rect x="22" y="250" width="22" height="32" rx="4" fill="url(#gTerra)"/><ellipse cx="33" cy="240" rx="10" ry="18" fill="url(#gGreen)"/><ellipse cx="24" cy="246" rx="6" ry="13" transform="rotate(-25 24 246)" fill="url(#gGreen)"/></g>
    <g><rect x="316" y="250" width="22" height="32" rx="4" fill="url(#gTerra)"/><ellipse cx="327" cy="240" rx="10" ry="18" fill="url(#gGreen)"/><ellipse cx="336" cy="246" rx="6" ry="13" transform="rotate(25 336 246)" fill="url(#gGreen)"/></g>
  </svg>`;
}
