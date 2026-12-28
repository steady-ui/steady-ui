import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

export function launchTestBrowser() {
  const executablePath = process.env.CHROME_EXECUTABLE
  // CI installs the pinned Playwright browser. Developers can reuse local Chrome.
  const channel = !executablePath && !existsSync(chromium.executablePath()) ? 'chrome' : undefined
  return chromium.launch({ executablePath, channel, args: ['--no-proxy-server'] })
}
