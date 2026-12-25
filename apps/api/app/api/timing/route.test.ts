import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { GET, POST } from './route';

function post(body: string): Promise<Response> {
  return POST(new NextRequest('https://api.test/api/timing', { method: 'POST', body }));
}

describe('/api/timing', () => {
  it('answers a JSON body that is not an object with 400', async () => {
    for (const body of ['null', '[]', '"Europe/Istanbul"', 'not json']) {
      const response = await post(body);
      expect(response.status, body).toBe(400);
      expect(await response.json()).toMatchObject({ success: false, code: 'VALIDATION_ERROR' });
    }
  });

  it('answers a timezone that is not an IANA name with 400', async () => {
    for (const body of ['{"timezone": 5}', '{"timezone": ["UTC"]}', '{"timezone": {"toString": null}}']) {
      expect((await post(body)).status, body).toBe(400);
    }
    expect((await post('{"timezone": "Mars/Olympus"}')).status).toBe(400);
    expect((await GET(new NextRequest('https://api.test/api/timing?timezone=Mars/Olympus'))).status).toBe(400);
  });

  it('gives the posting windows for the timezone asked for, or for UTC', async () => {
    const istanbul = await post('{"timezone": "Europe/Istanbul"}');
    expect(istanbul.status).toBe(200);
    expect((await istanbul.json()).data.timezone).toBe('Europe/Istanbul');

    const fallback = await post('{}');
    expect((await fallback.json()).data.timezone).toBe('UTC');

    const viaQuery = await GET(new NextRequest('https://api.test/api/timing?timezone=Asia/Tokyo'));
    expect((await viaQuery.json()).data.timezone).toBe('Asia/Tokyo');
  });
});
