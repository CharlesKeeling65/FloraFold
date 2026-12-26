const paths = {
  system: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 3v18M15 6.5v11M17.6 9v6',
  light: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  dark: 'M20.7 14.6A9.2 9.2 0 0 1 9.4 3.3a9.1 9.1 0 1 0 11.3 11.3Z',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  pen: 'm4 16 12-12 4 4-12 12H4zM14 6l4 4',
  undo: 'M9 5 3 11l6 6M3 11h12q6 0 6 8',
  redo: 'm15 5 6 6-6 6m6-6H9q-6 0-6 8',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  folder: 'M3 19V5h7l2 3h9v11zM3 10h18',
  save: 'M4 20V4h13l3 3v13ZM8 4v6h8V4m-8 16v-6h8v6',
  vase: 'M7 3h10c-4 6 4 10 1 16l-2 2H8l-2-2C3 13 11 9 7 3ZM8 7h8',
  basket: 'M2.5 10h19l-2 9a2 2 0 0 1-2 1.5h-11a2 2 0 0 1-2-1.5ZM6 10C6 0 18 0 18 10M8 14l.5 3M12 14v3M16 14l-.5 3',
  chevron: 'M5 9l7 7 7-7',
  wrap: 'm5 9 6 12h2l6-12-7 4ZM12 12V5M7 8C2 8 2 2 7 5l2 4M15 9l2-4c5-3 5 3 0 3M10 17h4M9 5Q12-2 15 5',
  full: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  reset: 'M3 10a9 9 0 1 1 1 7M3 4v6h6',
  top: 'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  mouse: 'M5 9a7 7 0 1 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4',
  tune: 'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h4m4 0h10M8 4v4m9 2v4M7 16v4',
  cut: 'M10 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 10l11 9M9 15 20 4',
  leaf: 'M4 19C0 6 13 7 20 3c0 11-4 20-14 16Zm-2 3 13-13',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  trash: 'M4 6h16M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
  list: 'M4 5h1m3 0h12M4 12h1m3 0h12M4 19h1m3 0h12',
  cross: 'M5 5l14 14M5 19 19 5',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  check: 'M4 12l6 6L20 6',
  down: 'M12 3v18M5 14l7 7 7-7',
  up: 'M12 21V3m-7 7 7-7 7 7',
  flower:
    'M12 7c-6-10-12 3-5 5-9 5 3 13 5 5 4 10 14-2 5-5 9-4-2-14-5-5Zm2 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
}
export const icon = (k) =>
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>'
