import { assembleGameData, type DataFiles } from './assemble';

// Vite inlines every JSON file under /data at build time.
const files = import.meta.glob('/data/**/*.json', { eager: true, import: 'default' });

const stripped: DataFiles = Object.fromEntries(
  Object.entries(files).map(([path, content]) => [path.replace(/^\/data\//, ''), content]),
);

export const gameData = assembleGameData(stripped);
