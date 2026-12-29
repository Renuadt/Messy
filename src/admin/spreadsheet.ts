import { strFromU8, unzipSync } from 'fflate';

function documentFor(part: Uint8Array | undefined) {
  if (!part) throw new Error('Spreadsheet worksheet is missing.');
  const xml = new DOMParser().parseFromString(strFromU8(part), 'application/xml');
  if (xml.querySelector('parsererror') || xml.doctype) throw new Error('Invalid spreadsheet XML.');
  return xml;
}

export function spreadsheetCsv(data: Uint8Array): string {
  let total = 0;
  const parts = unzipSync(data, {
    filter: ({ name, originalSize }) => {
      if (!/^xl\/(?:worksheets\/sheet1.xml|sharedStrings.xml)$/.test(name)) return false;
      total += originalSize;
      if (total > 4_000_000) throw new Error('Spreadsheet worksheet exceeds the import size limit.');
      return true;
    },
  });
  const sheet = documentFor(parts['xl/worksheets/sheet1.xml']);
  const strings = parts['xl/sharedStrings.xml']
    ? Array.from(documentFor(parts['xl/sharedStrings.xml']).querySelectorAll('si'), (entry) =>
        Array.from(entry.querySelectorAll('t'), (text) => text.textContent ?? '').join(''),
      )
    : [];
  const rows = [...sheet.querySelectorAll('sheetData > row')];
  if (rows.length > 2501) throw new Error('Spreadsheet supports up to 2,500 dish rows.');
  return rows
    .map((row) => {
      const values = Array.from({ length: 14 }, () => '');
      for (const cell of row.querySelectorAll('c')) {
        const column = /^([A-N])\d+$/.exec(cell.getAttribute('r') ?? '')?.[1];
        if (!column) continue;
        if (cell.querySelector('f')) throw new Error('Paste calculated results as values before importing.');
        const type = cell.getAttribute('t');
        const raw = cell.querySelector('v')?.textContent ?? '';
        values[column.charCodeAt(0) - 65] =
          type === 's'
            ? (strings[Number(raw)] ?? '')
            : type === 'inlineStr'
              ? [...cell.querySelectorAll('is t')].map((part) => part.textContent ?? '').join('')
              : type === 'b'
                ? raw === '1'
                  ? 'true'
                  : 'false'
                : raw;
      }
      return values.map((value) => '"' + value.replaceAll('"', '""') + '"').join(',');
    })
    .join('\n');
}
