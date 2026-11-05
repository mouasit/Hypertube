/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the API. Optional — falls back to http://localhost:3000. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
