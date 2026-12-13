/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AERODATABOX_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
