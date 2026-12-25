// Draws the share image and icons from the game's own pictures, using a browser.
// Run `node scripts/make-art.mjs` first. The results are committed.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const url = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`;
const art = (name) => url(`public/assets/art/${name}.svg`, 'image/svg+xml');
const font = url('public/assets/fonts/baloo-2-latin.woff2', 'font/woff2');
const img = (name, style) => `<img src="${art(name)}" style="position:absolute;${style}">`;
const person = (name, face, style) => img(`person-${name}`, style) + img(`face-${face}`, style);

const share = `<style>@font-face{font-family:B;src:url(${font});font-weight:400 800}body{margin:0}
  main{position:relative;width:1200px;height:630px;overflow:hidden;background:linear-gradient(#9fd0e6,#ffd9b0 80%)}
  h1{position:absolute;margin:0;left:44px;top:26px;font:800 150px/1 B;color:#ffd35c;-webkit-text-stroke:22px #3b2430;paint-order:stroke fill}
  h2{position:absolute;margin:0;left:50px;top:178px;font:700 62px/1 B;color:#fff8ea;-webkit-text-stroke:14px #3b2430;paint-order:stroke fill}</style>
  <main>${img('scene-nilavur', 'width:1500px;left:-150px;bottom:150px')}
  <div style="position:absolute;left:0;right:0;bottom:0;height:150px;background:#d9b98a;border-top:6px solid #3b2430"></div>
  ${img('stall-2', 'width:660px;left:30px;bottom:34px')}
  ${person('meera', 'happy', 'width:250px;left:640px;bottom:60px')}${person('grandmother', 'happy', 'width:250px;left:820px;bottom:60px')}${person('uncle', 'calm', 'width:250px;left:985px;bottom:60px')}
  <div style="position:absolute;left:640px;right:0;bottom:0;height:86px;background:#b9743e;border:6px solid #3b2430;border-width:6px 0 0 6px"></div>
  <h1>Chai Rush</h1><h2>The Blue Glass</h2></main>`;
const icon = `<style>body{margin:0}main{position:relative;width:512px;height:512px;overflow:hidden;background:#ffd35c}</style>
  <main><div style="position:absolute;inset:0;background:radial-gradient(circle at 35% 25%,#ffe9a8,#ffb84d)"></div>${img('kettle', 'width:410px;left:44px;top:54px')}</main>`;

const browser = await chromium.launch();
const shoot = async (html, width, height, path, scale = 1) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path });
  await page.close();
};
await shoot(share, 1200, 630, 'public/share.png');
await shoot(icon, 512, 512, 'public/icon-512.png');
await shoot(icon, 512, 512, 'public/icon-192.png', 0.375);
await browser.close();
