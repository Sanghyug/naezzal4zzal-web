import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/browser',testMatch:'analytics.spec.mjs',timeout:90000,workers:1,
webServer:process.env.ANALYTICS_TEST_BASE_URL?undefined:{command:'npm run dev:launch',url:'http://127.0.0.1:5173',reuseExistingServer:true},
use:{launchOptions:{executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH,args:JSON.parse(process.env.PLAYWRIGHT_CHROMIUM_ARGS_JSON || '[]')},baseURL:process.env.ANALYTICS_TEST_BASE_URL || 'http://127.0.0.1:5173',viewport:{width:390,height:844},trace:'retain-on-failure'},reporter:[['list'],['json',{outputFile:'artifacts/launch/analytics-browser.json'}]],outputDir:'artifacts/launch/analytics-browser'});
