/// <reference types="vite/client" />

// Типізація змінних середовища (доступні лише з префіксом VITE_)
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SOCKET_URL?: string;
  readonly VITE_APP_NAME?: string;
  readonly VITE_SITE_URL?: string;
  /** Вмикає інтеграційні тести проти реального API (див. src/test/integration.test.ts) */
  readonly VITE_INTEGRATION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Версія застосунку (з package.json) — вживається як «buster» кешу запитів: нова версія скидає збережений кеш */
declare const __APP_VERSION__: string;
