// The app's own pictograms, drawn here: the ones on the back of every game box (players, time, age) and the ones the
// filters use. One size box, `currentColor`, no library.

const PATHS = {
  meeple: <path d="M12 2.2c2.1 0 3.8 1.7 3.8 3.8 0 1-.4 1.8-1 2.5 2.9.7 6.2 2.4 7.2 4.3.5.9-.2 1.9-1.2 1.9h-3.6s2.9 4.8 3.4 6.2c.3 1-.3 1.5-1.2 1.5h-4.6c-.7 0-1-.2-1.3-.9L12 18.4l-1.5 3.1c-.3.7-.6.9-1.3.9H4.6c-.9 0-1.5-.5-1.2-1.5.5-1.4 3.4-6.2 3.4-6.2H3.2c-1 0-1.7-1-1.2-1.9 1-1.9 4.3-3.6 7.2-4.3-.6-.7-1-1.5-1-2.5 0-2.1 1.7-3.8 3.8-3.8Z" fill="currentColor" />,
  hourglass: <path d="M6 2.5h12M6 21.5h12M7.5 2.5v3.2c0 2.3 4.5 4.3 4.5 6.3s-4.5 4-4.5 6.3v3.2M16.5 2.5v3.2c0 2.3-4.5 4.3-4.5 6.3s4.5 4 4.5 6.3v3.2M9.5 19h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  age: <path d="M5 21v-7.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V21M3.5 21h17M5 16.2c1.2 0 1.2 1.2 2.3 1.2s1.2-1.2 2.4-1.2 1.1 1.2 2.3 1.2 1.2-1.2 2.3-1.2 1.2 1.2 2.4 1.2 1.1-1.2 2.3-1.2M12 11.500V8M12 5.2c.8-.9 1.300-1.600 0-2.900-1.300 1.300-.8 2 0 2.900Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />,
  weight: <path d="M9.2 7.5a2.800 2.800 0 1 1 5.600 0M6.800 7.500h10.400l2.300 12.200a1.500 1.500 0 0 1-1.500 1.800H6a1.500 1.500 0 0 1-1.500-1.800L6.800 7.500Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  feather: <path d="M19.500 4.500c-4.500-1.500-9.500 1-11 5.500L6 17.500l7.500-2.500c4.500-1.500 7.500-6 6-10.500ZM6 17.500 3.500 21M9 14.500h5.500M11 11h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  flame: <path d="M12 21.500c-3.600 0-6.500-2.600-6.500-6.300 0-3 2-4.700 3.200-6.700.9-1.500 1.200-3.200.9-5.500 3.600 1.600 5.200 4.500 5 7.400.9-.5 1.500-1.300 1.800-2.400 1.400 1.800 2.100 4 2.100 6.200 0 4.200-2.900 7.300-6.500 7.300Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
  die: <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3.5" y="3.500" width="17" height="17" rx="4" /><g fill="currentColor" stroke="none"><circle cx="8.500" cy="8.500" r="1.400" /><circle cx="15.500" cy="8.500" r="1.400" /><circle cx="12" cy="12" r="1.400" /><circle cx="8.500" cy="15.500" r="1.400" /><circle cx="15.500" cy="15.500" r="1.400" /></g></g>,
  search: <path d="M10.500 17a6.500 6.500 0 1 1 0-13 6.500 6.500 0 0 1 0 13ZM15.500 15.500 20.500 20.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
  sliders: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
  book: <path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500ZM12 6.500V20" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" />,
  phone: <path d="M8 2.500h8a1.500 1.500 0 0 1 1.500 1.500v16a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 20V4A1.500 1.500 0 0 1 8 2.500ZM10.500 18.500h3" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" />,
  close: <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />,
  back: <path d="M14.500 5 7.500 12l7 7" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />,
  next: <path d="M9.500 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />,
  list: <path d="M8.500 6.500h11M8.500 12h11M8.500 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />,
  boxes: <g fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinejoin="round"><rect x="3.500" y="9" width="6" height="11" rx="1" /><rect x="10.500" y="4" width="5" height="16" rx="1" /><rect x="16.500" y="11" width="4.500" height="9" rx="1" /><path d="M2.500 20.500h19.500" strokeLinecap="round" /></g>,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />,
  globe: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3.500 12h17M12 3c2.500 2.500 3.500 5.500 3.500 9s-1 6.500-3.500 9c-2.500-2.500-3.500-5.500-3.500-9s1-6.500 3.500-9Z" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round" />,
  cube: <path d="M12 2.800l8 4.400v9.600l-8 4.400-8-4.400V7.200l8-4.400ZM4 7.200l8 4.400 8-4.400M12 11.600v9.600" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" />,
  pencil: <path d="M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 0l.500.500a2.100 2.100 0 0 1 0 3L8.500 19 4 20ZM14.500 6l3.500 3.500" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" />,
  archive: <path d="M4 8.500h16v10a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500v-10ZM3 4.500h18v4H3v-4ZM9.500 12.500h5" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" />,
  scarecrow: <path d="M7 6.800h10M9.300 6.800l1.100-3.800h3.200l1.100 3.800M9.300 9.900a2.700 2.700 0 1 0 5.400 0 2.700 2.700 0 0 0-5.400 0ZM3.800 15.200h16.400M3.800 15.200l-1.300 1.500M3.800 15.200l-1.300-1.300M20.200 15.200l1.300 1.500M20.200 15.200l1.300-1.300M12 12.600v9M9.200 15.200l-.9 4.300h7.400l-.9-4.300" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" />,
  enter: <path d="M10 16.500 14.500 12 10 7.500M14.500 12H3.500M13.500 4h4.500a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
  external: <path d="M13.500 5H19v5.500M19 5l-8 8M10 6.500H6.500A1.500 1.500 0 0 0 5 8v9.500A1.500 1.500 0 0 0 6.500 19H16a1.500 1.500 0 0 0 1.500-1.500V14" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" />,
  trophy: <path d="M7.500 4h9v5a4.500 4.500 0 0 1-9 0V4ZM7.500 5.500H4.500V7a3 3 0 0 0 3 3M16.500 5.500h3V7a3 3 0 0 1-3 3M12 13.500V17M8.500 20h7M9.500 17h5" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" />,
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false" style={{ flex: 'none', display: 'block' }}>
      {PATHS[name]}
    </svg>
  );
}
