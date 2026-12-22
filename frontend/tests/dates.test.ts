import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addDays, daysBetween, lastWeeks, relativeDay, toDay, weekStart } from '../src/lib/dates';
import { isDone, streak } from '../src/lib/streak';

const original = process.env.TZ;
beforeEach(() => { process.env.TZ = 'America/Sao_Paulo'; });
afterEach(() => { process.env.TZ = original; });

describe('datas', () => {
  it('às 21h30 no Brasil ainda é o mesmo dia', () => {
    const night = new Date('2026-12-22T00:30:00Z');
    expect(night.toISOString().slice(0, 10)).toBe('2026-12-22'); // o jeito antigo errava
    expect(toDay(night)).toBe('2026-12-21');
  });

  it('atravessa mês, ano e horário de verão', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    process.env.TZ = 'America/New_York';
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
  });

  it('a semana começa na segunda', () => {
    expect(weekStart('2026-12-21')).toBe('2026-12-21');
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(lastWeeks('2026-12-23', 2)).toEqual(['2026-12-14', '2026-12-21']);
  });

  it('descreve o prazo em palavras', () => {
    expect(relativeDay('2026-12-21', '2026-12-21')).toEqual({ label: 'Hoje', late: false });
    expect(relativeDay('2026-12-18', '2026-12-21')).toEqual({ label: '3 dias de atraso', late: true });
    expect(relativeDay('2026-12-24', '2026-12-21').label).toBe('Em 3 dias');
  });
});

describe('sequência diária', () => {
  const habit = (...checkins: string[]) => ({ frequency: 'daily' as const, checkins });

  it('conta dias seguidos e não zera antes do dia acabar', () => {
    expect(streak(habit('2026-12-21', '2026-12-20', '2026-12-19'), '2026-12-21')).toBe(3);
    expect(streak(habit('2026-12-20', '2026-12-19'), '2026-12-21')).toBe(2);
    expect(streak(habit('2026-12-19'), '2026-12-21')).toBe(0);
  });
});

describe('sequência semanal', () => {
  const habit = (...checkins: string[]) => ({ frequency: 'weekly' as const, checkins });

  it('conta semanas, não dias', () => {
    expect(streak(habit('2026-12-23', '2026-12-15', '2026-12-10'), '2026-12-24')).toBe(3);
    expect(streak(habit('2026-12-15', '2026-12-16'), '2026-12-24')).toBe(1);
    expect(streak(habit('2026-12-01'), '2026-12-24')).toBe(0);
  });

  it('vale para a semana toda', () => {
    expect(isDone(habit('2026-12-21'), '2026-12-25')).toBe(true);
    expect(isDone(habit('2026-12-20'), '2026-12-21')).toBe(false);
  });
});
