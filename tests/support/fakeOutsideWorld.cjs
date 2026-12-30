/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Loaded into the app's own process (`node --require`) by the browser test. Everything
 * the app would call on the internet is answered here, and anything not on the list
 * THROWS - so a test run can neither spend money nor touch a real account or database.
 *
 *   Neon        -> the in-memory database (tests/support/neonServer.ts)
 *   Gemini      -> a made-up tutor
 *   Google TTS  -> a tenth of a second of silence
 *   Google login-> a made-up account; the "code" handed back is the e-mail address
 */
const { appendFileSync } = require('node:fs');
const { generateKeyPairSync, createSign } = require('node:crypto');
const dns = require('node:dns');

const neonUrl = process.env.E2E_NEON_URL;
const logFile = process.env.E2E_LOG;
if (!neonUrl || !logFile) throw new Error('E2E_NEON_URL and E2E_LOG are required');

const log = (entry) => appendFileSync(logFile, `${JSON.stringify(entry)}\n`);
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const LOCAL = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

// The backstop under the fetch guard: nothing in this process can look up a host name.
const realLookup = dns.lookup;
dns.lookup = (host, ...rest) => {
  if (LOCAL.has(host)) return realLookup(host, ...rest);
  log({ kind: 'blocked', url: `dns:${host}` });
  throw new Error(`[e2e] refused to look up ${host}`);
};

// 8 kHz, 8-bit mono WAV, 100 ms of silence.
function silence() {
  const samples = 800;
  const wav = Buffer.alloc(44 + samples, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples, 40);
  return wav.toString('base64');
}

const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

function googleIdToken(code) {
  // 'unverified:someone@example.test' is an address Google has not confirmed.
  const unverified = code.startsWith('unverified:');
  const email = code.replace(/^unverified:/, '');
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: 'https://accounts.google.com',
    aud: process.env.AUTH_GOOGLE_ID,
    sub: `google-${email.toLowerCase()}`,
    email,
    email_verified: !unverified,
    name: 'Test Person',
    iat: now,
    exp: now + 3600,
  };
  const head = `${b64({ alg: 'RS256', kid: 'e2e', typ: 'JWT' })}.${b64(payload)}`;
  return `${head}.${createSign('RSA-SHA256').update(head).sign(keys.privateKey, 'base64url')}`;
}

const TUTOR = {
  sv: { explanation: 'Var något är sägs med "estar".', quote: 'soy en casa', correction: 'estoy en casa' },
  es: { explanation: 'En inglés hace falta el sujeto.', quote: 'is late', correction: 'it is late' },
  en: { explanation: 'Being somewhere takes "estar".', quote: 'soy en casa', correction: 'estoy en casa' },
};

function gemini(body) {
  const system = JSON.stringify(body.systemInstruction ?? '');
  const parts = (body.contents ?? []).flatMap((c) => c.parts ?? [c]);
  const said = parts.map((p) => p.text ?? '').join('\n');
  const quick = !JSON.stringify(body.generationConfig ?? {}).includes('transcription');
  const reader = /svensk/i.test(system)
    ? 'sv'
    : /native\s+language is [^.]*Spanish|native language of the\s+learner: [^;]*Spanish/i.test(system)
      ? 'es'
      : 'en';
  log({
    kind: 'gemini',
    quick,
    reader,
    audio: parts.some((p) => p.inlineData),
    audioBytes: parts.reduce((n, p) => n + (p.inlineData?.data?.length ?? 0), 0),
    said,
  });
  const target = reader === 'es' ? 'Well done!' : '¡Muy bien!';
  const question = reader === 'es' ? 'What did you do today?' : '¿Qué hiciste hoy?';
  if (quick) return { tutorReply: target, followUpQuestion: question };
  // Fill-the-gap answers, and anything typed as "wrong", contain one mistake.
  const wrong = /Fill-the-gap|Learner's answer: wrong/.test(said);
  const mistake = TUTOR[reader];
  return {
    transcription: wrong ? mistake.quote : mistake.correction,
    errors: wrong
      ? [{ category: 'grammar', severity: 'moderate', ...mistake, patternKey: 'ser-vs-estar' }]
      : [],
    correctedUtterance: mistake.correction,
    tutorReply: target,
    followUpQuestion: question,
    learnedFact: null,
  };
}

const realFetch = globalThis.fetch;
globalThis.fetch = async function guardedFetch(input, init) {
  const request = new Request(input, init);
  const url = new URL(request.url);

  if (LOCAL.has(url.hostname)) return realFetch(input, init);
  if (url.hostname.endsWith('.e2e.invalid')) {
    return realFetch(neonUrl, { method: 'POST', body: await request.text() });
  }
  if (url.hostname === 'generativelanguage.googleapis.com') {
    const reply = gemini(JSON.parse(await request.text()));
    return json({ candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(reply) }] } }] });
  }
  if (url.hostname === 'texttospeech.googleapis.com') {
    const body = JSON.parse(await request.text());
    log({ kind: 'tts', text: body.input.text, voice: body.voice.name });
    return json({ audioContent: silence() });
  }
  if (url.href.startsWith('https://accounts.google.com/.well-known/openid-configuration')) {
    return json({
      issuer: 'https://accounts.google.com',
      authorization_endpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      token_endpoint: 'https://oauth2.googleapis.com/token',
      userinfo_endpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
      jwks_uri: 'https://www.googleapis.com/oauth2/v3/certs',
      response_types_supported: ['code'],
      subject_types_supported: ['public'],
      id_token_signing_alg_values_supported: ['RS256'],
      code_challenge_methods_supported: ['S256'],
    });
  }
  if (url.href === 'https://oauth2.googleapis.com/token') {
    const code = new URLSearchParams(await request.text()).get('code');
    return json({
      access_token: 'e2e',
      token_type: 'Bearer',
      expires_in: 3600,
      scope: 'openid email profile',
      id_token: googleIdToken(code),
    });
  }
  if (url.href === 'https://www.googleapis.com/oauth2/v3/certs') {
    return json({ keys: [{ ...keys.publicKey.export({ format: 'jwk' }), kid: 'e2e', use: 'sig', alg: 'RS256' }] });
  }

  log({ kind: 'blocked', url: url.origin });
  throw new Error(`[e2e] refused to call ${url.origin}`);
};
