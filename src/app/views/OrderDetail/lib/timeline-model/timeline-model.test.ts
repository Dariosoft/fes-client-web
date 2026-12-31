import { describe, expect, it } from 'vitest';
import { buildTimelineModel } from './timeline-model';

describe('timeline-model', () => {
  it('always builds the four milestones in order', () => {
    const model = buildTimelineModel([
      { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
    ]);

    expect(model.map((milestone) => milestone.status)).toEqual([
      'PLACED',
      'PREPARING',
      'SHIPPED',
      'RECEIVED',
    ]);
    expect(model.map((milestone) => milestone.label)).toEqual([
      'Pedido realizado',
      'En preparación',
      'Enviado',
      'Recibido',
    ]);
    expect(model[0]).toMatchObject({
      reached: true,
      occurredAt: '2026-12-31T14:00:00Z',
      actorRole: 'BUYER',
      actorLabel: 'Comprador',
    });
    expect(model[1]).toMatchObject({
      reached: false,
      occurredAt: null,
      actorRole: null,
      actorLabel: null,
    });
  });

  it('translates seller actors and resolves reached milestones regardless of input order', () => {
    const model = buildTimelineModel([
      { eventType: 'PREPARING', occurredAt: '2026-12-31T15:00:00Z', actorRole: 'SELLER' },
      { eventType: 'PLACED', occurredAt: '2026-12-31T14:00:00Z', actorRole: 'BUYER' },
    ]);

    expect(model[0].reached).toBe(true);
    expect(model[1].actorLabel).toBe('Vendedor');
    expect(model[2].reached).toBe(false);
    expect(model[3].reached).toBe(false);
  });
});
