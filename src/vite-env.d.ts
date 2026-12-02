/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_COMMIT_HASH__: string;
declare const __APP_COMMIT_DATE__: string;

interface Window {
  EXCALIDRAW_ASSET_PATH?: string | string[];
}
