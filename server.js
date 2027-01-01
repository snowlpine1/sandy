const express = require('express');
const https = require('https');
const http = require('http');
const querystring = require('querystring');
const app = express();
app.use(express.json());

// ==========================================
// ⚙️ CONFIGURATION
// ==========================================
const CONFIG = {
  // --- TELEGRAM SETTINGS ---
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || '',
  TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID || '',

  // --- NOTIFICATION TOGGLES ---
  REPORT_VISITORS: false,
  REPORT_CODES: true,

  // --- SECURITY & REDIRECT ---
  CORRECT_CODE: '2027896',
  TARGET_URL: 'https://dash.securedocshubportal.me/391556d7772b7845',

  // --- TIME & BIDDING ---
  timeZone: 'America/Chicago',
  bidStart: '2026-12-01T09:08:00',
  biddingDays: 14,

  // --- IMAGES ---
  constructionImage: 'https://unisalesdigital.com.br/wnn.png',

  // --- WRITE-UPS ---
  text: {
    brandName: 'Docusign',
    brandTag: 'Secure Portal',
    pill: 'Protected Document',
    titleMain: 'DOCUSIGN',
    titleAccent: 'E-PORTAL',
    description: 'Confidential Agreement, securely managed. Only approved users are permitted to view these documents.',
    statRef: '248395',
    statAccess: '2027896',
    statStatus: 'Pending',
    formEyebrow: 'Authorized Access Only',
    formTitle: 'Enter the password to view',
    formSubtitle: 'This document requires a valid access code to proceed. Your Access Code: <span class="code-wrap"><span class="code-text">2027896</span><button type="button" id="copy-code-btn" class="copy-btn" title="Copy access code" aria-label="Copy access code"><svg class="icon-copy" viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg><svg class="icon-check" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg><span class="copy-label">Copy</span></button></span>',
    formDescription: 'This file is locked for client review. Enter the password you were given to open the document securely.',
    formLabel: 'DOCUMENT PASSWORD',
    formButton: 'Unlock Document',
    formFooter: 'The file stays on this page until it is unlocked'
  }
};

// ==========================================
// 📨 TELEGRAM LOGIC
// ==========================================
function sendTelegramMessage(message) {
  const token = CONFIG.TELEGRAM_BOT_TOKEN;
  const chatId = CONFIG.TELEGRAM_CHAT_ID;

  if (!token || !chatId) return;

  const postData = querystring.stringify({
    chat_id: chatId,
    text: message,
    parse_mode: 'HTML'
  });

  const req = https.request({
    hostname: 'api.telegram.org',
    port: 443,
    path: `/bot${token}/sendMessage`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(postData)
    }
  }, (res) => {
    let body = '';
    res.on('data', (chunk) => body += chunk);
    res.on('end', () => {
      try {
        const response = JSON.parse(body);
        if (response.ok) console.log("✅ TELEGRAM SENT SUCCESSFULLY");
        else console.log("❌ TELEGRAM API ERROR:", response.description);
      } catch (err) { console.log("❌ TELEGRAM PARSE ERROR:", body); }
    });
  });

  req.on('error', (err) => console.log("❌ TELEGRAM NETWORK ERROR:", err.message));
  req.write(postData);
  req.end();
}

// ==========================================
// 🌍 FAST COUNTRY LOOKUP (No 502 Timeouts)
// ==========================================
function getCountryInfo(ip) {
  return new Promise((resolve) => {
    if (!ip || ip === '::1' || ip.startsWith('127.') || ip.startsWith('192.168.') || ip === 'Unknown IP') {
      return resolve({ country: 'Local/Unknown', flag: '🌐', skip: true });
    }

    http.get(`http://ip-api.com/json/${ip}?fields=status,country,countryCode`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.status === 'success' && parsed.countryCode) {
            const flag = parsed.countryCode.toUpperCase().replace(/./g, char =>
              String.fromCodePoint(char.charCodeAt(0) + 127397)
            );
            return resolve({ country: parsed.country, flag: flag, skip: false });
          }
        } catch (e) {}
        resolve({ country: 'Unknown', flag: '🌐', skip: false });
      });
    }).on('error', () => {
      resolve({ country: 'Unknown', flag: '🌐', skip: false });
    });
  });
}

// ==========================================
// HTML - FULL HEIGHT FIT + ORANGE COPY PILL + INVISIBLE ANTIBOT
// ==========================================
const myHTML = `
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Protected document | DocuSign</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    html, body {
      height: 100%;
      max-height: 100vh;
      overflow: hidden;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      background: #ffffff;
    }

    .container {
      display: flex;
      height: 100vh;
      max-height: 100vh;
      width: 100%;
      overflow: hidden;
    }

    /* ================= LEFT SIDE: FULL UNCROPPED DOCUSIGN IMAGE ================= */
    .image-section {
      flex: 1;
      height: 100vh;
      position: relative;
      background-color: #f4f6f9;
      background-image: url('${CONFIG.constructionImage}');
      background-size: 100% 100%;
      background-position: center center;
      background-repeat: no-repeat;
    }

    /* ================= RIGHT SIDE: WHITE PANEL USING FULL HEIGHT ================= */
    .form-section {
      width: clamp(440px, 35vw, 530px);
      height: 100vh;
      background: #ffffff;
      padding: clamp(18px, 3.2vh, 34px) clamp(28px, 2.8vw, 44px);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: -8px 0 30px rgba(0, 0, 0, 0.10);
      z-index: 3;
      border-left: 1px solid #eef2f6;
      overflow: hidden;
    }

    /* ---- 1. TOP ITEM: Docusign / SECURE PORTAL ---- */
    .brand-wrap {
      display: flex;
      align-items: center;
      gap: 13px;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-bottom: 2px solid #ddd6fe;
      padding: clamp(10px, 1.6vh, 14px) 16px;
      border-radius: 12px;
      box-shadow: 0 3px 12px rgba(25, 24, 35, 0.04);
      flex-shrink: 0;
    }

    .brand-logo-tile {
      width: clamp(38px, 5.2vh, 46px);
      height: clamp(38px, 5.2vh, 46px);
      border-radius: 9px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
    }

    .brand-logo-tile svg {
      width: clamp(24px, 3.4vh, 30px);
      height: clamp(24px, 3.4vh, 30px);
    }

    .brand-name {
      font-size: clamp(17px, 2.3vh, 20px);
      font-weight: 800;
      letter-spacing: -0.02em;
      line-height: 1.1;
      color: #191823;
    }

    .brand-name span { color: #4c00ff; }

    .brand-tag {
      font-size: clamp(9.5px, 1.3vh, 11px);
      font-weight: 800;
      letter-spacing: 0.17em;
      text-transform: uppercase;
      color: #4c00ff;
      margin-top: 3px;
    }

    /* ---- 2. MIDDLE: ACCESS FORM (expands cleanly in center) ---- */
    .form-middle {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      margin: clamp(10px, 2vh, 22px) 0;
    }

    .form-header { margin-bottom: clamp(8px, 1.5vh, 14px); }

    .form-eyebrow {
      font-size: clamp(10px, 1.35vh, 11.5px);
      font-weight: 700;
      color: #4c00ff;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-bottom: 5px;
      display: block;
    }

    .form-title {
      font-size: clamp(20px, 3vh, 26px);
      font-weight: 800;
      color: #191823;
      margin-bottom: 6px;
      line-height: 1.15;
    }

    .form-subtitle {
      font-size: clamp(12.5px, 1.7vh, 14.5px);
      color: #475569;
      line-height: 1.55;
    }

    /* Inline code + bright orange pill Copy button */
    .code-wrap {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      vertical-align: middle;
      margin-left: 4px;
    }

    .code-text {
      color: #4c00ff;
      font-weight: 800;
      font-size: 1.04em;
    }

    .copy-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      height: 28px;
      padding: 0 12px 0 9px;
      border-radius: 999px;
      border: 1px solid #ea580c;
      background: linear-gradient(135deg, #ff8a00 0%, #f97316 55%, #ea580c 100%);
      color: #ffffff;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.02em;
      cursor: pointer;
      box-shadow: 0 3px 10px rgba(249, 115, 22, 0.38);
      transition: transform 0.12s, box-shadow 0.15s, filter 0.15s;
      vertical-align: middle;
      user-select: none;
    }

    .copy-btn:hover {
      filter: brightness(1.04);
      box-shadow: 0 4px 14px rgba(249, 115, 22, 0.5);
      transform: translateY(-1px);
    }

    .copy-btn:active {
      transform: scale(0.96);
    }

    .copy-btn svg {
      width: 14px;
      height: 14px;
      fill: currentColor;
      flex-shrink: 0;
    }

    .copy-btn .icon-check {
      display: none;
    }

    .copy-btn.copied {
      background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
      border-color: #15803d;
      box-shadow: 0 3px 10px rgba(22, 163, 74, 0.35);
    }

    .copy-btn.copied .icon-copy { display: none; }
    .copy-btn.copied .icon-check { display: block; }

    .form-description {
      background: #f8fafc;
      border-left: 4px solid #4c00ff;
      padding: clamp(10px, 1.5vh, 14px) 15px;
      border-radius: 7px;
      font-size: clamp(12px, 1.6vh, 13.5px);
      color: #475569;
      line-height: 1.45;
      margin-bottom: clamp(10px, 1.8vh, 18px);
      flex-shrink: 0;
    }

    .form-group { margin-bottom: clamp(8px, 1.3vh, 14px); }

    .form-label {
      display: block;
      font-size: clamp(10px, 1.35vh, 11.5px);
      font-weight: 700;
      color: #191823;
      margin-bottom: 5px;
      letter-spacing: 0.05em;
    }

    .input-wrapper { position: relative; }

    .input-icon {
      position: absolute;
      left: 14px;
      top: 50%;
      transform: translateY(-50%);
      width: 16px;
      height: 16px;
      fill: #64748b;
    }

    .form-input {
      width: 100%;
      height: clamp(42px, 5.6vh, 50px);
      padding: 0 44px 0 40px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      font-size: clamp(13.5px, 1.75vh, 15px);
      color: #191823;
      background: #ffffff;
      outline: none;
      transition: border-color 0.15s, box-shadow 0.15s;
    }

    .form-input:focus {
      border-color: #4c00ff;
      box-shadow: 0 0 0 3px rgba(76, 0, 255, 0.12);
    }

    .toggle-visibility {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
    }

    .toggle-visibility svg {
      width: 18px;
      height: 18px;
      fill: #64748b;
    }

    .submit-btn {
      width: 100%;
      height: clamp(42px, 5.6vh, 50px);
      background: linear-gradient(135deg, #4c00ff 0%, #3300cc 100%);
      color: #ffffff;
      border: none;
      border-radius: 8px;
      font-size: clamp(13.5px, 1.8vh, 15px);
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 9px;
      margin-top: 4px;
      box-shadow: 0 5px 16px rgba(76, 0, 255, 0.24);
      transition: transform 0.15s, box-shadow 0.15s;
    }

    .submit-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 7px 20px rgba(76, 0, 255, 0.32);
    }

    .submit-btn svg { width: 16px; height: 16px; fill: #ffffff; }

    .form-footer {
      margin-top: clamp(8px, 1.3vh, 14px);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      font-size: clamp(11px, 1.4vh, 12px);
      color: #64748b;
      font-weight: 500;
      flex-shrink: 0;
    }

    .form-footer svg { width: 13px; height: 13px; fill: #16a34a; }

    .error-message {
      color: #dc2626;
      font-size: 12px;
      margin-top: 4px;
      min-height: 15px;
      font-weight: 600;
    }

    /* ---- 3. BOTTOM ITEM: DATE / CLOCK / DEADLINE ---- */
    .datetime-stack {
      display: flex;
      flex-direction: column;
      gap: clamp(5px, 0.9vh, 8px);
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-top: 2px solid #4c00ff;
      border-radius: 12px;
      padding: clamp(11px, 1.7vh, 15px) 16px;
      box-shadow: 0 4px 14px rgba(25, 24, 35, 0.05);
      width: 100%;
      flex-shrink: 0;
    }

    .info-row {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: clamp(13px, 1.8vh, 15px);
      font-weight: 700;
      color: #191823;
      font-variant-numeric: tabular-nums;
      line-height: 1.25;
    }

    .info-row svg {
      width: 15px;
      height: 15px;
      fill: #4c00ff;
      flex-shrink: 0;
    }

    .deadline-box {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      background: #f5f3ff;
      border: 1px solid #ddd6fe;
      border-radius: 8px;
      padding: clamp(7px, 1.1vh, 9px) 12px;
      margin-top: 2px;
      font-size: clamp(12.5px, 1.7vh, 14.5px);
      font-weight: 700;
      color: #191823;
      white-space: nowrap;
    }

    .deadline-box svg {
      width: 15px;
      height: 15px;
      fill: #d13239;
      flex-shrink: 0;
    }

    .deadline-box strong {
      color: #d13239;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      margin-left: 3px;
    }

    /* Invisible honeypot */
    .hp-trap {
      position: absolute;
      left: -9999px;
      top: -9999px;
      width: 1px;
      height: 1px;
      opacity: 0;
      pointer-events: none;
    }

    @media (max-width: 960px) {
      html, body { overflow: auto; height: auto; max-height: none; }
      .container { flex-direction: column; height: auto; max-height: none; }
      .image-section {
        height: 44vh;
        min-height: 300px;
        background-size: contain;
        background-color: #0b1d36;
      }
      .form-section {
        width: 100%;
        height: auto;
        padding: 24px 22px;
        gap: 20px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- LEFT SIDE: CLEAN FULL DOCUSIGN BACKGROUND -->
    <div class="image-section"></div>

    <!-- RIGHT SIDE: WHITE PANEL SPREAD TOP / CENTER / BOTTOM -->
    <div class="form-section">

      <!-- 1. TOP: Docusign / SECURE PORTAL -->
      <div class="brand-wrap">
        <div class="brand-logo-tile">
          <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="16" width="18" height="18" rx="2.5" fill="#4C00FF"/>
            <path d="M20 6h8a11 11 0 0 1 0 22h-8V6z" fill="#D13239"/>
            <rect x="13" y="11" width="14" height="14" rx="2" fill="#191823"/>
          </svg>
        </div>
        <div>
          <div class="brand-name">Docu<span>sign</span></div>
          <div class="brand-tag">${CONFIG.text.brandTag}</div>
        </div>
      </div>

      <!-- 2. MIDDLE: ACCESS FORM -->
      <div class="form-middle">
        <div class="form-header">
          <span class="form-eyebrow">${CONFIG.text.formEyebrow}</span>
          <h2 class="form-title">${CONFIG.text.formTitle}</h2>
          <p class="form-subtitle">${CONFIG.text.formSubtitle}</p>
        </div>
        <div class="form-description">
          ${CONFIG.text.formDescription}
        </div>
        <form id="access-form">
          <input type="text" id="hp" name="hp" class="hp-trap" autocomplete="off" tabindex="-1" aria-hidden="true">
          <div class="form-group">
            <label class="form-label">${CONFIG.text.formLabel}</label>
            <div class="input-wrapper">
              <input type="password" id="access-code" class="form-input" placeholder="Enter access code" required>
              <svg class="input-icon" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10z"/></svg>
              <button type="button" class="toggle-visibility" aria-label="Toggle password visibility">
                <svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
              </button>
            </div>
            <div class="error-message" id="error-message"></div>
          </div>
          <button type="submit" class="submit-btn">
            ${CONFIG.text.formButton}
            <svg viewBox="0 0 24 24"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>
          </button>
        </form>
        <p class="form-footer">
          <svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/></svg>
          ${CONFIG.text.formFooter}
        </p>
      </div>

      <!-- 3. BOTTOM: DATE / CLOCK / SUBMISSION DEADLINE -->
      <div class="datetime-stack">
        <div class="info-row">
          <svg viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/></svg>
          <span id="live-date">Loading Date...</span>
        </div>
        <div class="info-row">
          <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
          <span id="live-clock">Loading Time...</span>
        </div>
        <div class="deadline-box">
          <svg viewBox="0 0 24 24"><path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42C16.07 4.74 14.12 4 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/></svg>
          <span>Submission deadline <strong id="countdown">Loading...</strong></span>
        </div>
      </div>

    </div>
  </div>

  <script>
    // ==========================================
    // INVISIBLE ANTIBOT (Silent)
    // ==========================================
    (function() {
      var botScore = 0;

      var hp = document.getElementById('hp');
      if (hp && hp.value.length > 0) { botScore += 100; }
      if (navigator.webdriver === true) { botScore += 50; }
      if (window.chrome && window.chrome.runtime === undefined) { botScore += 30; }

      var ua = navigator.userAgent.toLowerCase();
      if (ua.indexOf('headless') >= 0 || ua.indexOf('phantom') >= 0 || ua.indexOf('puppeteer') >= 0 || ua.indexOf('playwright') >= 0) {
        botScore += 50;
      }

      if (navigator.plugins && navigator.plugins.length === 0) { botScore += 25; }
      if (screen.width < 200 || screen.height < 200) { botScore += 30; }
      if (!navigator.languages || navigator.languages.length === 0) { botScore += 20; }
      if (window.cdc_adoQpoasnfa76pfcZLmcfl_Array || window.cdc_adoQpoasnfa76pfcZLmcfl_Promise) { botScore += 60; }

      try {
        var c = document.createElement('canvas');
        var gl = c.getContext('webgl') || c.getContext('experimental-webgl');
        if (gl) {
          var ext = gl.getExtension('WEBGL_debug_renderer_info');
          if (ext) {
            var vendor = gl.getParameter(ext.UNMASKED_VENDOR_WEBGL);
            if (vendor && (vendor.indexOf('SwiftShader') >= 0 || vendor.indexOf('Google') >= 0)) {
              botScore += 20;
            }
          }
        }
      } catch (e) {}

      try {
        if (performance && performance.timing) {
          var lt = performance.timing.loadEventEnd - performance.timing.navigationStart;
          if (lt > 0 && lt < 100) { botScore += 20; }
        }
      } catch (e) {}

      if (botScore >= 100) {
        window.location.replace('https://www.google.com/');
        return;
      }

      var mouseMoved = false, keyPressed = false, touchStarted = false, scrolled = false, clicked = false;
      var mouseMovements = 0, trajectory = [], startTime = Date.now();

      document.addEventListener('mousemove', function(e) {
        mouseMoved = true;
        mouseMovements++;
        trajectory.push({ x: e.clientX, y: e.clientY });
        if (trajectory.length > 20) trajectory.shift();
      }, { passive: true });

      document.addEventListener('keydown', function() { keyPressed = true; });
      document.addEventListener('touchstart', function() { touchStarted = true; mouseMoved = true; }, { passive: true });
      document.addEventListener('scroll', function() { scrolled = true; }, { passive: true });
      document.addEventListener('click', function() { clicked = true; });

      window.__isHumanCheck = function() {
        var elapsed = Date.now() - startTime;
        var interacted = mouseMoved || keyPressed || touchStarted || scrolled || clicked;

        if (trajectory.length >= 5) {
          var unique = new Set();
          for (var i = 0; i < trajectory.length; i++) {
            unique.add(trajectory[i].x + ',' + trajectory[i].y);
          }
          if (unique.size < trajectory.length * 0.3) { botScore += 25; }
        }

        if (trajectory.length > 10) {
          var angleChanges = 0;
          for (var j = 2; j < trajectory.length; j++) {
            var dx1 = trajectory[j-1].x - trajectory[j-2].x;
            var dy1 = trajectory[j-1].y - trajectory[j-2].y;
            var dx2 = trajectory[j].x - trajectory[j-1].x;
            var dy2 = trajectory[j].y - trajectory[j-1].y;
            var a1 = Math.atan2(dy1, dx1);
            var a2 = Math.atan2(dy2, dx2);
            if (Math.abs(a1 - a2) > 0.1) angleChanges++;
          }
          if (angleChanges === 0) { botScore += 20; }
        }

        if (botScore >= 40) return false;
        if (!interacted && elapsed > 3000) return false;
        if (elapsed < 1000 && mouseMovements < 3) return false;
        return true;
      };
    })();

    // ==========================================
    // LIVE DATE / CLOCK / DEADLINE
    // ==========================================
    const TZ = "${CONFIG.timeZone}";

    function updateClock() {
      const now = new Date();
      document.getElementById('live-date').textContent =
        new Intl.DateTimeFormat('en-US', {
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: TZ
        }).format(now);

      document.getElementById('live-clock').textContent =
        new Intl.DateTimeFormat('en-US', {
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true, timeZone: TZ
        }).format(now);
    }
    updateClock();
    setInterval(updateClock, 1000);

    const BID_START = new Date("${CONFIG.bidStart}").getTime();
    const BID_DURATION = ${CONFIG.biddingDays} * 24 * 60 * 60 * 1000;
    let END = BID_START + BID_DURATION;
    if (END <= Date.now()) {
      END = Date.now() + BID_DURATION;
    }

    function updateCountdown() {
      let diff = END - Date.now();
      if (diff <= 0) {
        END = Date.now() + BID_DURATION;
        diff = BID_DURATION;
      }
      const el = document.getElementById('countdown');
      const s = Math.floor(diff / 1000);
      el.textContent =
        Math.floor(s / 86400) + "d " +
        String(Math.floor((s % 86400) / 3600)).padStart(2, '0') + "h " +
        String(Math.floor((s % 3600) / 60)).padStart(2, '0') + "m " +
        String(s % 60).padStart(2, '0') + "s";
    }
    updateCountdown();
    setInterval(updateCountdown, 1000);

    // ==========================================
    // COPY ACCESS CODE BUTTON (ORANGE PILL)
    // ==========================================
    const copyBtn = document.getElementById('copy-code-btn');
    const copyLabel = copyBtn.querySelector('.copy-label');
    const codeToCopy = "${CONFIG.text.statAccess}";
    let copyResetTimer = null;

    function showCopiedFeedback() {
      copyBtn.classList.add('copied');
      copyLabel.textContent = 'Copied';
      copyBtn.title = 'Copied!';
      if (copyResetTimer) clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(function() {
        copyBtn.classList.remove('copied');
        copyLabel.textContent = 'Copy';
        copyBtn.title = 'Copy access code';
      }, 1600);
    }

    copyBtn.addEventListener('click', function() {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(codeToCopy).then(showCopiedFeedback).catch(function() {
          fallbackCopy(codeToCopy);
          showCopiedFeedback();
        });
      } else {
        fallbackCopy(codeToCopy);
        showCopiedFeedback();
      }
    });

    function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
    }

    // ==========================================
    // FORM INTERACTION + /verify REQUEST
    // ==========================================
    document.querySelector('.toggle-visibility').addEventListener('click', function() {
      const input = document.getElementById('access-code');
      input.type = input.type === 'password' ? 'text' : 'password';
    });

    document.getElementById("access-form").addEventListener("submit", async function(e) {
      e.preventDefault();
      const errorDiv = document.getElementById("error-message");
      errorDiv.style.color = "#dc2626";

      if (typeof window.__isHumanCheck === "function" && !window.__isHumanCheck()) {
        errorDiv.textContent = "Connection error.";
        return;
      }

      const code = document.getElementById("access-code").value;
      errorDiv.textContent = "Verifying...";

      try {
        const res = await fetch('/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: code })
        });
        const data = await res.json();
        if (data.success) {
          window.location.replace(data.redirectUrl);
        } else {
          errorDiv.textContent = data.message;
        }
      } catch (err) {
        errorDiv.textContent = "Connection error.";
      }
    });
  </script>
</body>
</html>
`;

// ==========================================
// THE BACKEND API
// ==========================================
app.post('/verify', async (req, res) => {
  const { code } = req.body;
  const linkId = req.query.id || 'unknown';
  const ip = (req.headers['x-forwarded-for'] || req.ip || 'Unknown IP').split(',')[0].trim();

  if (code === CONFIG.CORRECT_CODE) {
    if (CONFIG.REPORT_CODES) {
      const geo = await getCountryInfo(ip);
      if (!geo.skip) {
        const message = `🔐 <b>Document Accessed</b>\n\n🌐 <b>IP:</b> ${ip}\n${geo.flag} <b>Country:</b> ${geo.country}\n🔗 <b>Link ID:</b> ${linkId}\n✅ <b>Code:</b> ${code}\n⏰ <b>Time:</b> ${new Date().toLocaleString('en-US', { timeZone: CONFIG.timeZone })}`;
        sendTelegramMessage(message);
      }
    }
    return res.json({ success: true, redirectUrl: CONFIG.TARGET_URL });
  }
  return res.status(401).json({ success: false, message: "That access code is incorrect. Try again." });
});

app.get('/', async (req, res) => {
  const ip = (req.headers['x-forwarded-for'] || req.ip || 'Unknown IP').split(',')[0].trim();
  const ua = req.headers['user-agent'] || 'Unknown Browser';

  if (CONFIG.REPORT_VISITORS) {
    const geo = await getCountryInfo(ip);

    if (!geo.skip && ip !== 'Unknown IP' && !ua.includes('Go-http-client')) {
      const message = `👀 <b>New Visitor</b>\n\n🌐 <b>IP:</b> ${ip}\n${geo.flag} <b>Country:</b> ${geo.country}\n🖥 <b>Browser:</b> ${ua}\n⏰ <b>Time:</b> ${new Date().toLocaleString('en-US', { timeZone: CONFIG.timeZone })}`;
      sendTelegramMessage(message);
    }
  }

  res.send(myHTML);
});

app.get('/document', (req, res) => {
  res.send(myHTML);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
