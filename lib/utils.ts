import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const getDirName = () => path.dirname(fileURLToPath(import.meta.url));

export const getRootName = () => path.join(getDirName(), '..');

export const getPackageJson = (): { version: string } => {
  return JSON.parse(fs.readFileSync(path.join(getRootName(), 'package.json')).toString('utf-8'));
};
