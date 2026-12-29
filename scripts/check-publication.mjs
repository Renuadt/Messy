import { readFile } from 'node:fs/promises';
import { parsePublication } from '../src/domain/publication.ts';

const path = process.argv[2] ?? 'public/srm-menu.json';
const publication = parsePublication(JSON.parse(await readFile(path, 'utf8')));
if (process.env.MESSY_REQUIRE_APPROVED_MENU === '1' && !publication.snapshots.length) {
  throw new Error('Add a reviewed SRM menu release before deploying.');
}
console.log('Validated SRM publication: ' + publication.snapshots.length + ' accepted menu snapshots.');
