/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The backend's address. Empty in development: the app asks /exec, which Vite passes to `npm run backend:local`. */
  readonly VITE_APPS_SCRIPT_URL?: string;
  /** Set by `npm run dev:local`: ask the local backend even when VITE_APPS_SCRIPT_URL has the real one. */
  readonly VITE_LOCAL_BACKEND?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
