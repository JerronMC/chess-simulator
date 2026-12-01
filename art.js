// Original SVG icons and chess pieces (no emoji, no external libraries).
const P={
play:'M7 4l13 8-13 8z',book:'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M8 7h7M8 11h7',puzzle:'M9 3h6v4a2 2 0 104 0v6h-4a2 2 0 100 4h4v4H9v-4a2 2 0 10-4 0H3V9h4a2 2 0 100-4z',bell:'M6 17v-6a6 6 0 1112 0v6l2 2H4zM10 21h4',wrench:'M14.500 6.500a4 4 0 005 5L10 21a2 2 0 01-3-3z',cart:'M3 4h3l2 11h11l2-8H7M9 20h.01M18 20h.01',trophy:'M7 4h10v5a5 5 0 01-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 21h8M10 18h4',
bot:'M5 9h14v11H5zM12 9V5M12 5h.01M9 13h.01M15 13h.01M9 17h6M2 13v3M22 13v3',shop:'M4 8h16l-1 13H5zM8 10V7a4 4 0 018 0v3',
bag:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9',user:'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7',
chart:'M4 21V11h4v10M10 21V4h4v17M16 21v-7h4v7',users:'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-5 3-7 7-7s7 2 7 7M16 4a4 4 0 010 7M18 14c3 1 4 3 4 7',
gear:'M12 15a3 3 0 100-6 3 3 0 000 6zM12 2l2 3 3-1 1 4 4 1-2 3 2 3-4 1-1 4-3-1-2 3-2-3-3 1-1-4-4-1 2-3-2-3 4-1 1-4 3 1z',
chat:'M4 4h16v12H10l-6 5z',gift:'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 2 4 5 8 7M12 7c3-5 8-2 4 0',
back:'M15 5l-7 7 7 7',x:'M6 6l12 12M18 6L6 18',check:'M4 12l5 5L20 6',plus:'M12 5v14M5 12h14',clip:'M20 11l-8 8a5 5 0 01-7-7l9-9a3.500 3.500 0 015 5l-9 9a2 2 0 01-3-3l8-8',
send:'M3 11l18-8-8 18-2-8z',mic:'M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zM5 11a7 7 0 0014 0M12 18v4',micoff:'M3 3l18 18M9 9v3a3 3 0 005 2M15 10V6a3 3 0 00-6-1M5 11a7 7 0 0011 6M19 11v2M12 18v4',
flag:'M5 22V3M5 4h13l-3 4 3 4H5',hand:'M3 12l5-5 4 3 4-3 5 5-7 7a3 3 0 01-4 0zM12 10l-3 3',flip:'M4 8h14l-4-4M20 16H6l4 4',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
shield:'M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z',logout:'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',refresh:'M20 11a8 8 0 10-2 6M20 4v7h-7',horn:'M3 10v4h4l9 6V4l-9 6zM19 9a4 4 0 010 6',
sword:'M4 4l11 11M20 4L9 15M6 14l4 4M18 14l-4 4M4 20l3-3M20 20l-3-3',bulb:'M9 18h6M10 22h4M12 2a7 7 0 00-4 13h8a7 7 0 00-4-13z',list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
globe:'M12 22a10 10 0 100-20 10 10 0 000 20zM2 12h20M12 2c7 6 7 14 0 20-7-6-7-14 0-20',file:'M6 2h8l5 5v15H6zM14 2v6h5',term:'M3 4h18v16H3zM7 9l3 3-3 3M13 15h4',
expand:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',star:'M12 3l3 6 6 1-4.500 4 1 7-5.500-3-5.500 3 1-7L3 10l6-1z',moon:'M20 15A9 9 0 019 4a9 9 0 1011 11z',smile:'M12 22a10 10 0 100-20 10 10 0 000 20zM8 14c2 3 6 3 8 0M9 9h.01M15 9h.01'};
export const icon=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
export const coin='<svg class="cur" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffc933" stroke="#8a5a00" stroke-width="2"/><circle cx="12" cy="12" r="5.500" fill="none" stroke="#8a5a00" stroke-width="1.500"/></svg>';
export const gem='<svg class="cur" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#5fd6ff" stroke="#0b5f86" stroke-width="2" stroke-linejoin="round"/><path d="M2 9h20M9 9l3 12 3-12" fill="none" stroke="#0b5f86"/></svg>';
const base='<path d="M10 38h25v4H10z"/><path d="M13 33h19l3 5H10z"/>';
const S={
p:'<path d="M22.500 8a5.300 5.300 0 0 1 2.800 9.800c3.700 2.100 5.700 6.300 5.700 15.200H14c0-8.900 2-13.100 5.700-15.200A5.300 5.300 0 0 1 22.500 8z"/><path class="line" d="M17.500 24h10"/>',
r:'<path d="M13 7h4.500v3.500h3V7h4v3.500h3V7H32v9.500L29.500 19l1.500 14H14l1.500-14L13 16.500z"/><path class="line" d="M15.500 19h14M14.500 28h16"/>',
n:'<path d="M13 33c.5-9 4-12 9-16-2-1-5.500-.5-8 2.500l-3-1 3-5.500c1.600-2.800 3-4.400 5.200-5.700l1.200-3.300 3 3c7 1.300 12.500 8.400 11.600 18.500-.2 2.200-.9 4.200-1.500 7.500z"/><circle class="eye" cx="21" cy="12.500" r="1.400"/><path class="line" d="M13.500 18.500l3 1.200M26 13c3 2 5 6 4.500 11"/>',
b:'<path d="M16 33c.8-5 3-6.500 3-10.500h7c0 4 2.200 5.500 3 10.500z"/><path d="M22.500 7.500c5.500 4.500 8.800 8.800 6.800 13.200-1 2.100-3.200 3.300-6.800 3.300s-5.800-1.200-6.800-3.300c-2-4.400 1.300-8.700 6.800-13.200z"/><circle cx="22.500" cy="5.500" r="2.300"/><path class="line" d="M22.500 11.500v8M19 15.500h7M17 28h11"/>',
q:'<path d="M14 33L7.500 12l8.500 9 1.800-13 4.700 12.500L27.200 8 29 21l8.500-9L31 33z"/><circle cx="7.500" cy="10.500" r="2.400"/><circle cx="17.800" cy="6.500" r="2.400"/><circle cx="22.500" cy="5" r="2.400"/><circle cx="27.200" cy="6.500" r="2.400"/><circle cx="37.500" cy="10.500" r="2.400"/><path class="line" d="M15 28h15"/>',
k:'<path d="M20.500 2.500h4V6H28v4h-3.500v3.500h-4V10H17V6h3.500z"/><path d="M14 33c-9.500-8-8-19 .5-18 3.800.5 5.800 2.800 8 5 2.200-2.200 4.200-4.500 8-5 8.500-1 10 10 .5 18z"/><path class="line" d="M15 28h15"/>'
};
export const piece=(p,cols=['#fbf7ee','#25222c'])=>{const w=p===p.toUpperCase(),f=cols[w?0:1],st=w?'#2a2433':'#e9e3f5';
  return`<svg viewBox="0 0 45 45" style="--ps:${st}" fill="${f}" stroke="#17131f" stroke-width="1.700" stroke-linejoin="round">${S[p.toLowerCase()]}${base}</svg>`;};
