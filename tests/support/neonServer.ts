import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { PGlite, types } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from '../../src/lib/db/schema';

/**
 * An isolated Postgres (PGlite: real Postgres, in this process, in memory) behind the
 * little HTTP protocol the app's own driver speaks (`@neondatabase/serverless`, POST /sql).
 * The app under test keeps its production database code, driver included; only the far end
 * is different. Nothing is written to disk and nothing leaves this machine.
 */

type SqlRequest = { query: string; params?: unknown[] };

// Neon sends every value as text and lets the client parse it, so nothing is parsed here.
const asText = Object.fromEntries(Object.values(types).map((oid) => [oid, (value: string) => value]));
const asIs = Object.fromEntries(Object.values(types).map((oid) => [oid, (value: unknown) => String(value)]));

export async function startNeonServer() {
  const pg = new PGlite();
  const db = drizzle(pg, { schema });
  await migrate(db, { migrationsFolder: join(process.cwd(), 'drizzle') });

  async function run(target: Pick<PGlite, 'query'>, { query, params = [] }: SqlRequest) {
    const result = await target.query(query, params, {
      rowMode: 'array',
      parsers: asText,
      serializers: asIs,
    });
    return {
      command: query.trim().split(/\s+/)[0].toUpperCase(),
      rowCount: result.affectedRows ?? result.rows.length,
      rows: result.rows,
      fields: result.fields,
      rowAsArray: true,
    };
  }

  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', async () => {
      const reply = (status: number, body: unknown) => {
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(JSON.stringify(body));
      };
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString()) as SqlRequest | { queries: SqlRequest[] };
        if ('queries' in body) {
          const results = await pg.transaction(async (tx) => {
            const all = [];
            for (const item of body.queries) all.push(await run(tx as unknown as PGlite, item));
            return all;
          });
          reply(200, { results });
        } else {
          reply(200, await run(pg, body));
        }
      } catch (error) {
        const { message, code, detail, constraint, table } = error as Record<string, unknown>;
        reply(400, { message, code, detail, constraint, table, severity: 'ERROR' });
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    db,
    url: `http://127.0.0.1:${port}/sql`,
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await pg.close();
    },
  };
}

/** A connection string that resolves nowhere: `.invalid` is reserved for exactly that. */
export const FAKE_DATABASE_URL = 'postgresql://e2e:e2e@db.e2e.invalid/e2e';
