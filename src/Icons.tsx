const paths = {
  sound: 'M3 9h4l5-4v14l-5-4H3zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13',
  silent: 'M3 9h4l5-4v14l-5-4H3zM16 9.5l5 5M21 9.5l-5 5',
  full: 'M3 9V4h5M16 4h5v5M3 15v5h5m8 0h5v-5',
  shrink: 'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
  next: 'M3 12h17m-6-6 6 6-6 6',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16.5 7.5l-2.8 6.2-6.2 2.8 2.8-6.2z',
  mouse: 'M5.5 9a6.5 6.5 0 1 1 13 0v6a6.5 6.5 0 1 1-13 0ZM12 6.5v3',
  bell: 'M3 17h18M2 20h20M4 17a8 8 0 0 1 16 0M12 9V5m-2 0h4',
  bed: 'M2 19v-13m0 10h20v3m0-3v-4q0-2-2-2h-8v6m-10-3h10M7 12a2.4 2.4 0 1 1 .001 0',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  reports:'M4 3v18h17M9 16v-5m5 5V6m5 10V9',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6m0-10v.2',
  down: 'M12 4v16m-7-7 7 7 7-7',
  up: 'M12 20V4m-7 7 7-7 7 7',
  external: 'M5 19 19 5M6 5h13v13',
  chevron: 'm6 9 6 6 6-6',
  plus: 'M5 12h14M12 5v14',
  check: 'm4.5 12 5 5 10-10',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4m0-15.6-1.4 1.4M5.6 18.4l-1.4 1.4',
  moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  twilight: 'M6 16a6 6 0 0 1 12 0M2 16h20M5 20h14M12 3v3M2.5 7.5 5 10m16.5-2.5L19 10',
  edit: 'M16 4l4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z',
  hotel: 'M2 21h20M5 21V3h14v18M10 21v-5h4v5M9 7h1m4 0h1M9 11h1m4 0h1',
  menu: 'M3 8h18M3 16h18',
  close: 'm5 5 14 14M19 5 5 19',
}

export function Icon({name, size = 20}: {name: keyof typeof paths; size?: number}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
