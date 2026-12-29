import { describe, expect, it } from 'vitest';
import { cleanupAccountData, TABLES } from '../../scripts/cleanup-account-data.mjs';

function fakeClient(failOn?: string) {
  const queries: string[] = [];
  return {
    queries,
    query: async (sql: string) => {
      queries.push(sql);
      if (failOn && sql.includes(failOn)) throw new Error('failed');
      return { rows: [{ found: 'yes', n: '3' }], rowCount: 3 };
    },
  };
}

describe('cleanupAccountData', () => {
  it('only counts by default', async () => {
    const client = fakeClient();
    expect(await cleanupAccountData(client)).toMatchObject({ users: 3 });
    expect(client.queries.some((sql) => sql.startsWith('DELETE'))).toBe(false);
  });

  it('deletes children before users in one transaction', async () => {
    const client = fakeClient();
    await cleanupAccountData(client, { apply: true });
    expect(client.queries.filter((sql) => sql.startsWith('DELETE'))).toEqual(TABLES.map((t: string) => `DELETE FROM "${t}"`));
    expect(TABLES.at(-1)).toBe('users');
    expect(client.queries.at(-1)).toBe('COMMIT');
  });

  it('rolls back when a delete fails', async () => {
    const client = fakeClient('DELETE FROM "users"');
    await expect(cleanupAccountData(client, { apply: true })).rejects.toThrow('failed');
    expect(client.queries.at(-1)).toBe('ROLLBACK');
  });
});
