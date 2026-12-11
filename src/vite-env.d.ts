/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Slug of the company this deployment serves (one deployment per company). */
  readonly VITE_COMPANY_SLUG?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
