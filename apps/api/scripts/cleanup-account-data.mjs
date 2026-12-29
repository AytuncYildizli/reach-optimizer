// Removes stored account data left from before learning moved into the extension.
// Dry run by default. See docs/account-data-cleanup.md.
import { pathToFileURL } from 'node:url';

// Children first, because of foreign keys.
export const TABLES = ['tweet_metrics', 'tracked_tweets', 'analyses', 'users'];

/** Counts rows per table and, with apply, deletes them in one transaction. */
export async function cleanupAccountData(client, { apply = false } = {}) {
  const counts = {};
  await client.query('BEGIN');
  try {
    for (const table of TABLES) {
      const { rows } = await client.query('SELECT to_regclass($1) AS found', [table]);
      if (!rows[0].found) continue;
      counts[table] = apply
        ? (await client.query(`DELETE FROM "${table}"`)).rowCount
        : Number((await client.query(`SELECT count(*) AS n FROM "${table}"`)).rows[0].n);
    }
    await client.query(apply ? 'COMMIT' : 'ROLLBACK');
    return counts;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('Set DATABASE_URL.');
    process.exit(1);
  }
  const apply = process.argv.includes('--apply');
  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    console.log(`Database host: ${new URL(connectionString).hostname}`);
    console.table(await cleanupAccountData(client, { apply }));
    console.log(apply ? 'Deleted.' : 'Dry run. Nothing was deleted. Add --apply to delete these rows.');
  } finally {
    await client.end();
  }
}
