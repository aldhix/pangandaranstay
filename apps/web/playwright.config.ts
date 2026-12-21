// Test UI (Playwright). Mock = JSON Kontrak API di docs/plans, tanpa backend. Jalankan: scripts/run.sh web e2e
import { defineConfig, devices } from '@playwright/test';

const PORT = 5199; // beda dari port dev owner (5173) agar tidak bentrok

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    screenshot: 'only-on-failure', // gambar otomatis saat gagal (test-results/)
    trace: 'off',
  },
  projects: [
    // HP dulu (docs/kit/DESAIN.md): lebar 390 px, layar sentuh
    { name: 'hp', use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort --bypass-lock`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
    // Alamat API palsu: semua permintaan ke sini dijawab mock di test. Sesuaikan nama variabel dengan src/config.ts.
    env: { VITE_API_URL: 'http://api.test', VITE_TURNSTILE_SITE_KEY: '1x00000000000000000000AA', VITE_ADMIN_WHATSAPP: '6281234567890' },
  },
});
