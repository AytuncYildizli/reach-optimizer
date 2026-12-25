import { describe, expect, it } from 'vitest';
import { scorePostingActivity } from '../posting-activity';

describe('scorePostingActivity', () => {
  it('tells an account posting more than 5 times a day to slow down, not speed up', () => {
    const heavy = scorePostingActivity(10);
    expect(heavy).toMatchObject({ score: 8, status: 'warning' });
    expect(heavy.tip).toContain('diminishing returns');
    expect(heavy.tip).not.toContain('Post more frequently');
  });

  it('gives full marks for 2 to 5 posts a day', () => {
    expect(scorePostingActivity(2)).toEqual({ score: 15, status: 'great' });
    expect(scorePostingActivity(5)).toEqual({ score: 15, status: 'great' });
  });

  it('nudges an account posting once a day toward the optimal range', () => {
    expect(scorePostingActivity(1)).toMatchObject({ score: 10, status: 'good' });
    expect(scorePostingActivity(1.9)).toMatchObject({ score: 10, status: 'good' });
  });

  it('asks an account posting a few times a week to post more', () => {
    const light = scorePostingActivity(0.3);
    expect(light).toMatchObject({ score: 5, status: 'warning' });
    expect(light.tip).toContain('Post more frequently');
  });

  it('flags a nearly silent account as critical', () => {
    expect(scorePostingActivity(0.29)).toMatchObject({ score: 0, status: 'critical' });
    expect(scorePostingActivity(0)).toMatchObject({ score: 0, status: 'critical' });
  });
});
