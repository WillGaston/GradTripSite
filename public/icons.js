const paths={
 overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 destinations:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2Zm6-2v15m6-12v15"/>',
 budget:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 11h18"/>',
 checklists:'<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M9 4V2h6v2m-7 6 1 1 2-3m2 2h3m-8 6 1 1 2-3m2 2h3"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m0-15a3 3 0 0 1 0 6m3 3a5 5 0 0 1 3 5"/>',
 settings:'<path d="M3 7h7m5 0h6M3 17h12m4 0h2"/><circle cx="12" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>',
 moon:'<path d="M20 15A8 8 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z"/>',
 pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 plane:'<path d="m2 12 8-2 5-8 2 1-2 7 6-1 1 2-8 3-3 7-2 1 1-8-6 1Z"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',chev:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 bag:'<rect x="4" y="7" width="16" height="14" rx="3"/><path d="M9 7V4h6v3"/>',
 list:'<path d="m3 6 2 2 3-4m3 3h9M3 14l2 2 3-4m3 3h9"/>',edit:'<path d="m4 16 12-12 4 4L8 20l-5 1Z"/>',trash:'<path d="M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3"/>',plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m4 12 5 5L20 6"/>',book:'<path d="M4 4h13a2 2 0 0 1 2 2v15H6a2 2 0 0 1-2-2Zm0 13h15M8 4v13"/>'
};
export const I=(name,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||'')+'</svg>';
