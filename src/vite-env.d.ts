/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The backend's address. Empty in development: the app asks /exec, which Vite passes to `npm run backend:local`. */
  readonly VITE_APPS_SCRIPT_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
