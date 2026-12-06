import { HealthController } from '../health.controller';

describe('HealthController', () => {
  it('reports process liveness without claiming database readiness', () => {
    expect(new HealthController().check()).toEqual({ data: { status: 'ok' } });
  });
});
