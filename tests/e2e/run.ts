/**
 * The browser test: npm run test:e2e
 *
 * Runs the real production build on this machine, in a 375x812 Chromium with a fake
 * microphone, against an in-memory database and made-up outside services. It uses no
 * account, no key and no money, and any call to a real address fails the run.
 *
 *   E2E_SKIP_BUILD=1     use the build that is already in .next
 *   E2E_ONLY=swedish     run one part: swedish, english, spanish or access
 *
 * Screenshots of every screen end up in test-results/e2e/.
 */
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FAKE_DATABASE_URL, startNeonServer } from '../support/neonServer';
import { checkAccess } from './access';
import { launchBrowser } from './browser';
import { walkPath, type Path } from './journey';

export type TestDatabase = Awaited<ReturnType<typeof startNeonServer>>['db'];
export type Check = (name: string, run: () => Promise<void>) => Promise<void>;

const ROOT = process.cwd();
const only = process.env.E2E_ONLY;

const PATHS: Path[] = [
  { name: 'swedish', pair: 'es-PY>sv-speaker', language: 'sv-SE', locale: 'sv', email: 'swedish@example.test' },
  { name: 'english', pair: 'es-PY>en-speaker', language: 'en-US', locale: 'en', email: 'english@example.test' },
  { name: 'spanish', pair: 'en>es-speaker', language: 'es-PY', locale: 'es', email: 'spanish@example.test' },
];
const PEOPLE = {
  owner: 'owner@example.test',
  learner: 'learner@example.test',
  other: 'other@example.test',
  removed: 'removed@example.test',
  stranger: 'stranger@example.test',
  mixedCase: 'mixed.case@example.test',
};

const children: ChildProcess[] = [];

/** Our own environment without anything that could reach a real account. */
function cleanEnv(extra: Record<string, string>): NodeJS.ProcessEnv {
  const keep = ['PATH', 'HOME', 'TMPDIR', 'LANG', 'NODE_EXTRA_CA_CERTS'];
  const base = Object.fromEntries(keep.flatMap((k) => (process.env[k] ? [[k, process.env[k]]] : [])));
  return { ...base, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1', ...extra } as NodeJS.ProcessEnv;
}

async function runToEnd(command: string, args: string[], env: NodeJS.ProcessEnv) {
  const child = spawn(command, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  child.stdout.on('data', (d) => (output += d));
  child.stderr.on('data', (d) => (output += d));
  const code = await new Promise((resolve) => child.on('close', resolve));
  if (code !== 0) throw new Error(`${command} ${args.join(' ')} failed (${code}):\n${output.slice(-3000)}`);
}

async function main() {
  const started = Date.now();
  const scratch = mkdtempSync(join(tmpdir(), 'idioma-e2e-'));
  const logFile = join(scratch, 'outside.log');
  writeFileSync(logFile, '');
  const outside = () =>
    readFileSync(logFile, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { kind: string; url?: string; said?: string; reader?: string; quick?: boolean });

  if (!process.env.E2E_SKIP_BUILD) {
    // Fonts are fetched at build time, so this step - and only this one - keeps the proxy.
    const proxy = Object.fromEntries(Object.entries(process.env).filter(([k]) => /proxy|ssl_cert|ca_bundle/i.test(k)));
    await runToEnd('npm', ['run', 'build'], cleanEnv(proxy as Record<string, string>));
  }

  const neon = await startNeonServer();
  const fakes = {
    NODE_OPTIONS: `--require ${JSON.stringify(join(ROOT, 'tests/support/fakeOutsideWorld.cjs'))}`,
    E2E_NEON_URL: neon.url,
    E2E_LOG: logFile,
    DATABASE_URL: FAKE_DATABASE_URL,
    AUTH_GOOGLE_ID: 'e2e-client',
    AUTH_GOOGLE_SECRET: 'e2e-client-secret',
  };
  // The owner's own seed script, so that is tested too.
  await runToEnd(process.execPath, ['--import', 'tsx', 'scripts/seed.ts'], cleanEnv(fakes));

  async function startApp(port: number, invited: string[]) {
    const origin = `http://localhost:${port}`;
    const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], {
      cwd: ROOT,
      env: cleanEnv({
        ...fakes,
        AUTH_SECRET: 'e2e-only-not-a-secret',
        AUTH_URL: origin,
        GEMINI_API_KEY: 'e2e',
        GOOGLE_TTS_API_KEY: 'e2e',
        OWNER_EMAILS: PEOPLE.owner,
        INVITED_EMAILS: invited.join(','),
      }),
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    children.push(child);
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    for (let i = 0; i < 150; i++) {
      if (child.exitCode !== null) break;
      if (await fetch(`${origin}/offline`).then((r) => r.ok, () => false)) return { origin, output: () => output };
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`the app did not start on ${port}:\n${output}`);
  }

  const invited = [...PATHS.map((p) => p.email), PEOPLE.learner, PEOPLE.other, PEOPLE.mixedCase];
  const [server, serverAfterRemoval] = await Promise.all([
    startApp(4310, [...invited, PEOPLE.removed]),
    startApp(4311, invited),
  ]);
  const browser = await launchBrowser();

  let passed = 0;
  const failures: string[] = [];
  const check: Check = async (name, run) => {
    try {
      await run();
      passed += 1;
      console.log(`ok    ${name}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${name}\n${message}`);
      console.log(`FAIL  ${name}\n${message.replace(/^/gm, '      ')}`);
    }
  };

  const jobs = [
    ...PATHS.filter((p) => !only || only === p.name).map((path) =>
      walkPath(browser, server.origin, neon.db, path, check),
    ),
    ...(!only || only === 'access'
      ? [
          checkAccess({
            browser,
            db: neon.db,
            server,
            serverAfterRemoval,
            emails: PEOPLE,
            modelCalls: (marker) => outside().filter((e) => e.kind === 'gemini' && e.said?.includes(marker)).length,
            check,
          }),
        ]
      : []),
  ];
  for (const result of await Promise.allSettled(jobs)) {
    if (result.status === 'rejected') failures.push(String(result.reason));
  }

  await check('outside world: the app tried to reach nothing it should not', async () => {
    assert.deepEqual(outside().filter((e) => e.kind === 'blocked'), []);
  });
  if (!only) {
    await check('the tutor is asked to explain in each learner’s own language', async () => {
      assert.deepEqual([...new Set(outside().filter((e) => e.kind === 'gemini').map((e) => e.reader))].sort(), ['en', 'es', 'sv']);
    });
  }
  if (process.env.E2E_SERVER_LOG) console.log(server.output());

  await browser.close();
  await neon.close();
  rmSync(scratch, { recursive: true, force: true });
  console.log(`\n${passed} passed, ${failures.length} failed, ${Math.round((Date.now() - started) / 1000)} s`);
  return failures.length === 0 ? 0 : 1;
}

main()
  .catch((error) => {
    console.error(error);
    return 1;
  })
  .then((code) => {
    for (const child of children) child.kill();
    process.exit(code);
  });
