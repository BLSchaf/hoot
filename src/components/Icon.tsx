const PATHS = {
  home: "M4 11 L12 4 L20 11 V19 a1.5 1.5 0 0 1 -1.5 1.5 H15 V15 H9 v5.5 H5.5 A1.5 1.5 0 0 1 4 19 Z",
  chart: "M4 20 H20 M6.5 16 V11 M12 16 V5 M17.5 16 V8.5",
  camera: "M4 8.5 A1.5 1.5 0 0 1 5.5 7 H8 L9.5 4.5 H14.5 L16 7 H18.5 A1.5 1.5 0 0 1 20 8.5 V17.5 A1.5 1.5 0 0 1 18.5 19 H5.5 A1.5 1.5 0 0 1 4 17.5 Z M12 16 a3.3 3.3 0 1 0 0 -6.6 a3.3 3.3 0 0 0 0 6.6 Z",
  images: "M4 6.5 A1.5 1.5 0 0 1 5.5 5 H18.5 A1.5 1.5 0 0 1 20 6.5 V17.5 A1.5 1.5 0 0 1 18.5 19 H5.5 A1.5 1.5 0 0 1 4 17.5 Z M4 16 L9 11 L13 15 L15.5 12.5 L20 17 M15.5 9 h.01",
  tap: "M12 3 V6 M12 18 V21 M3 12 H6 M18 12 H21 M12 16.5 a4.5 4.5 0 1 0 0 -9 a4.5 4.5 0 0 0 0 9 Z M12 12 h.01",
  settings: "M4 7 H13 M17 7 H20 M4 17 H7 M11 17 H20 M15 9 a2 2 0 1 0 0 -4 a2 2 0 0 0 0 4 Z M9 19 a2 2 0 1 0 0 -4 a2 2 0 0 0 0 4 Z",
  back: "M14.5 5 L7.5 12 L14.5 19",
  close: "M6 6 L18 18 M18 6 L6 18",
  undo: "M8 5 L4 9 L8 13 M4.5 9 H14 A5 5 0 0 1 14 19 H9",
  rotate: "M19 5 V9.5 H14.5 M18.6 9.2 A7.3 7.3 0 1 0 19.3 13",
  trash: "M5 7 H19 M9.5 7 V4.5 H14.5 V7 M7 7 L7.8 19.5 H16.2 L17 7",
  edit: "M5 19 L5.8 15.2 L15.6 5.4 A1.6 1.6 0 0 1 17.9 5.4 L18.6 6.1 A1.6 1.6 0 0 1 18.6 8.4 L8.8 18.2 Z",
  plus: "M12 5 V19 M5 12 H19",
  minus: "M5 12 H19",
  filter: "M4 6 H20 M7 12 H17 M10 18 H14",
  table: "M4 5.5 H20 V18.5 H4 Z M4 10 H20 M4 14.2 H20 M10 5.5 V18.5",
  next: "M9.5 5 L16.5 12 L9.5 19",
  check: "M5 12.5 L10 17.5 L19 7",
  school: "M12 5 L22 10 L12 15 L2 10 Z M6 12.2 V17 C9 19.6 15 19.6 18 17 V12.2 M22 10 V15",
  download: "M12 4 V15 M7.5 11 L12 15.5 L16.5 11 M5 20 H19",
  upload: "M12 16 V5 M7.5 9 L12 4.5 L16.5 9 M5 20 H19",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
