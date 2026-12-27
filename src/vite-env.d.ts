/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Company of the addresses without one, such as plain localhost. */
  readonly VITE_COMPANY_SLUG?: string
  /** Domain under which each company has its address. Left out in development: localhost. */
  readonly VITE_BASE_DOMAIN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
