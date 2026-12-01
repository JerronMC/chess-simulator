// Original SVG icons and chess pieces (no emoji, no external libraries).
const P={
play:'M7 4l13 8-13 8z',trophy:'M7 4h10v5a5 5 0 01-10 0zM7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4M12 14v4M8 21h8M10 18h4',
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
p:'<path d="M17 33c1-6 3-8 3-12h5c0 4 2 6 3 12z"/><path d="M16.500 20h12v3h-12z"/><circle cx="22.500" cy="14" r="6"/>',
r:'<path d="M15 33l1.500-17h12L30 33z"/><path d="M12 6h5v4h3V6h5v4h3V6h5v10H12z"/>',
n:'<path d="M14 33c0-8 8-9 8-14l-7 4-5-2v-4l8-9 1-5 4 4c8 1 12 8 11 16-.500 4-2 6-2 10z"/><circle class="eye" cx="19" cy="13" r="1.400"/>',
b:'<path d="M16 33c1-5 3-6 3-9h7c0 3 2 4 3 9z"/><path d="M22.500 7c6 5 9 9 7 13-1 3-3 4-7 4s-6-1-7-4c-2-4 1-8 7-13z"/><circle cx="22.500" cy="5" r="2.500"/><path class="line" d="M22.500 12v8M19 16h7"/>',
q:'<path d="M14 33l-6-22 8 9 2-13 4.500 12L27 7l2 13 8-9-6 22z"/><circle cx="8" cy="10" r="2.500"/><circle cx="18" cy="6" r="2.500"/><circle cx="27" cy="6" r="2.500"/><circle cx="37" cy="10" r="2.500"/>',
k:'<path d="M20.500 2h4v4h4v4h-4v5h-4v-5h-4V6h4z"/><path d="M15 33c-9-9-7-19 1-18 4 .500 5.500 3 6.500 5 1-2 2.500-4.500 6.500-5 8-1 10 9 1 18z"/>'};
export const piece=(p,cols=['#fbf7ee','#25222c'])=>{const w=p===p.toUpperCase(),f=cols[w?0:1],st=w?'#2a2433':'#e9e3f5';
  return`<svg viewBox="0 0 45 45" style="--ps:${st}" fill="${f}" stroke="#17131f" stroke-width="1.700" stroke-linejoin="round">${S[p.toLowerCase()]}${base}</svg>`;};
