export type Bencode = typeof import('bencode').default;

let bencodePromise: Promise<Bencode> | null = null;

// bencode 4 is ESM only ("exports": {"import": ...}) and the server is CommonJS: require('bencode') crashes.
// import() still works in CommonJS (module: nodenext keeps it as a real import), but it is async:
// load it once and reuse the same promise everywhere
export function loadBencode(): Promise<Bencode> {
  bencodePromise ??= import('bencode').then((bencodeModule) => bencodeModule.default);
  return bencodePromise;
}
