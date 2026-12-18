/** Small line icons (24×24), drawn with the current text color. */
const PATHS = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10',
  story: 'M5 4.5h10.5a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3v-12zM5 16.5a3 3 0 0 1 3-3h10.5',
  photos: 'M4 6.5h16v12H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 9.5h.01',
  app: 'M12 8.5v7M8.5 12h7M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
  heart:
    'M12 20.5s-7.5-4.6-9.6-9.2C.9 7.9 3 4 6.7 4c2 0 3.5 1.1 4.3 2.4C11.8 5.1 13.3 4 15.3 4 19 4 21.1 7.9 19.6 11.3 17.5 15.9 12 20.5 12 20.5z',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z',
  calendar: 'M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4',
  image: 'M4 5.5h16v13H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = 'h-6 w-6' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
