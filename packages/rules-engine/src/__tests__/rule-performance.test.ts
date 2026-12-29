import { describe, expect, it } from 'vitest';
import {
  generateWeightAdjustments,
  summarizeRule,
  type RulePerformance,
} from '../learning/rule-performance';

function rule(overrides: Partial<RulePerformance>): RulePerformance {
  return {
    ruleId: 'signal:reply',
    timesTriggered: 6,
    timesNotTriggered: 6,
    avgOutcomeWhenTriggered: 60,
    avgOutcomeWhenNotTriggered: 30,
    lift: 30,
    ...overrides,
  };
}

describe('generateWeightAdjustments', () => {
  it('raises a signal whose posts did better', () => {
    expect(generateWeightAdjustments([rule({ lift: 20 })])).toEqual({ 'signal:reply': 4 });
  });

  it('lowers a signal whose posts did worse', () => {
    expect(generateWeightAdjustments([rule({ lift: -20 })])).toEqual({ 'signal:reply': -4 });
  });

  it('clamps an adjustment to 6 points either way', () => {
    expect(generateWeightAdjustments([rule({ lift: 90 })])).toEqual({ 'signal:reply': 6 });
    expect(generateWeightAdjustments([rule({ lift: -90 })])).toEqual({ 'signal:reply': -6 });
  });

  it('ignores a lift of 10 points or less', () => {
    expect(generateWeightAdjustments([rule({ lift: 10 })])).toEqual({});
    expect(generateWeightAdjustments([rule({ lift: -10 })])).toEqual({});
    expect(generateWeightAdjustments([rule({ lift: 11 })])).toEqual({ 'signal:reply': 2 });
  });

  it('ignores a signal that fired on every post', () => {
    const alwaysFires = rule({
      ruleId: 'signal:dwell',
      timesTriggered: 12,
      timesNotTriggered: 0,
      avgOutcomeWhenTriggered: 60,
      avgOutcomeWhenNotTriggered: 0,
      lift: 60,
    });
    expect(generateWeightAdjustments([alwaysFires])).toEqual({});
  });

  it('needs three posts on each side of the comparison', () => {
    expect(generateWeightAdjustments([rule({ timesTriggered: 2 })])).toEqual({});
    expect(generateWeightAdjustments([rule({ timesNotTriggered: 2 })])).toEqual({});
    expect(
      generateWeightAdjustments([rule({ timesTriggered: 3, timesNotTriggered: 3 })]),
    ).toEqual({ 'signal:reply': 6 });
  });

  it('keys each adjustment by its rule', () => {
    const adjustments = generateWeightAdjustments([
      rule({ ruleId: 'signal:reply', lift: 20 }),
      rule({ ruleId: 'signal:report', lift: -15 }),
      rule({ ruleId: 'signal:click', lift: 3 }),
    ]);
    expect(adjustments).toEqual({ 'signal:reply': 4, 'signal:report': -3 });
  });
});

describe('summarizeRule', () => {
  it('reports counts, averages, and the lift between the two groups', () => {
    expect(summarizeRule('signal:reply', [80, 60], [40, 20, 30])).toEqual({
      ruleId: 'signal:reply',
      timesTriggered: 2,
      timesNotTriggered: 3,
      avgOutcomeWhenTriggered: 70,
      avgOutcomeWhenNotTriggered: 30,
      lift: 40,
    });
  });

  it('yields no adjustment for a signal with nothing to compare against', () => {
    const alwaysFires = summarizeRule('signal:dwell', [90, 95, 100, 85], []);
    expect(alwaysFires.timesNotTriggered).toBe(0);
    expect(generateWeightAdjustments([alwaysFires])).toEqual({});

    const neverFires = summarizeRule('signal:vqv', [], [50, 70, 60]);
    expect(neverFires.timesTriggered).toBe(0);
    expect(generateWeightAdjustments([neverFires])).toEqual({});
  });
});
