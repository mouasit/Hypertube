export type Bencode = typeof import('bencode').default;

let bencodePromise: Promise<Bencode> | null = null;

export function loadBencode(): Promise<Bencode> {
  bencodePromise ??= import('bencode').then((bencodeModule) => bencodeModule.default);
  return bencodePromise;
}
