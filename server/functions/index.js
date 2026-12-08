// Firebase Cloud Function: trades the Azure Speech key (kept secret on the server)
// for a 10-minute token the app uses for pronunciation scoring.
//
// Setup (once):
//   firebase functions:secrets:set AZURE_SPEECH_KEY
//   firebase functions:secrets:set AZURE_SPEECH_REGION   (for example: eastus)
//   firebase deploy --only functions
// Then put the function URL in the app's .env as EXPO_PUBLIC_SPEECH_TOKEN_URL.
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

const KEY = defineSecret('AZURE_SPEECH_KEY');
const REGION = defineSecret('AZURE_SPEECH_REGION');

// Simple per-instance limit so one device can't burn the free monthly hours.
const hits = new Map();
const LIMIT_PER_HOUR = 60;

exports.speechToken = onRequest({ secrets: [KEY, REGION], cors: true, maxInstances: 5 }, async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('POST only');
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 3600e3);
  if (recent.length >= LIMIT_PER_HOUR) return res.status(429).send('Too many requests');
  recent.push(now);
  hits.set(ip, recent);

  const region = REGION.value().trim();
  const r = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': KEY.value().trim(), 'Content-Length': '0' },
  });
  if (!r.ok) return res.status(502).send('Token request failed');
  res.json({ token: await r.text(), region });
});
