import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const getDirName = () => path.dirname(fileURLToPath(import.meta.url));

export const getRootName = () => path.join(getDirName(), '..');

export const getPackageJson = (): { version: string } =>
  JSON.parse(fs.readFileSync(path.join(getRootName(), 'package.json')).toString('utf-8'));
