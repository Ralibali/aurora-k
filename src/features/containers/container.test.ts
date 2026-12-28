import { describe, expect, it } from 'vitest';
import { buildServiceInstructions, emptyServiceDetails } from '@/lib/assignment-services';
import { loginDestination } from '@/lib/login-destination';
import { daysLabel, emptyMovementForm, filterContainers, jobContainers, mapUrl, movementError, nextActions, numberSeries, parseNumbers, parseVolume, placeLabel, type Container } from './container';
import { createContainerLabels } from './container-labels';

const container = (patch: Partial<Container>): Container => ({
  id: '1', company_id: 'c', number: 'C-001', kind: '', volume_m3: null, status: 'depot', customer_name: '', project_number: '', address: '', note: '',
  lat: null, lng: null, status_since: '2026-12-01T08:00:00Z', updated_at: '', updated_by_name: '', archived_at: null, ...patch,
});

describe('containrar', () => {
  it('fills in a number series and keeps the zeros', () => {
    const series = numberSeries('C-001', 100);
    expect([series[0], series[99], series.length]).toEqual(['C-001', 'C-100', 100]);
    expect(numberSeries('8', 3)).toEqual(['8', '9', '10']);
    expect(numberSeries('Blå', 3)).toEqual([]);
    expect(numberSeries('C-1', 501)).toEqual([]);
    expect(parseNumbers(' A1\n\nA2, A3;A4 ')).toEqual(['A1', 'A2', 'A3', 'A4']);
    expect([parseVolume(''), parseVolume('10,5'), parseVolume('tio'), parseVolume('0')]).toEqual([null, 10.5, undefined, undefined]);
  });

  it('finds by customer, project and address and sorts by number', () => {
    const items = [container({ number: 'C-10', customer_name: 'Bygg AB', project_number: 'P-17', status: 'on_site' }), container({ number: 'C-2', address: 'Storgatan 1', customer_name: 'Bygg AB' })];
    expect(filterContainers(items, '', 'all').map(c => c.number)).toEqual(['C-2', 'C-10']);
    expect(filterContainers(items, 'bygg p-17', 'all').map(c => c.number)).toEqual(['C-10']);
    expect(filterContainers(items, 'bygg', 'depot').map(c => c.number)).toEqual(['C-2']);
  });

  it('asks for a place and a reason only when they are needed', () => {
    expect(movementError('delivered', 'depot', emptyMovementForm)).toContain('adress');
    expect(movementError('delivered', 'depot', { ...emptyMovementForm, lat: 58, lng: 15 })).toBeNull();
    expect(movementError('updated', 'on_site', emptyMovementForm)).toContain('adress');
    expect(movementError('updated', 'depot', emptyMovementForm)).toBeNull();
    expect(movementError('out_of_service', 'depot', emptyMovementForm)).toContain('varför');
    expect(nextActions('on_truck')).not.toContain('picked_up');
    expect(nextActions('depot')).not.toContain('returned');
  });

  it('counts days by the Swedish calendar', () => {
    expect(daysLabel('2026-12-27T22:30:00Z', new Date('2026-12-28T06:00:00Z'))).toBe('1 dag');
    expect(daysLabel('2026-12-27T23:30:00Z', new Date('2026-12-28T06:00:00Z'))).toBe('sedan i dag');
    expect(daysLabel('2026-10-20T10:00:00Z', new Date('2026-10-30T10:00:00Z'))).toBe('10 dagar');
  });

  it('never shows a container on a truck as standing at the old address', () => {
    const onTruck = container({ status: 'on_truck', address: 'Storgatan 1' });
    expect(placeLabel(onTruck)).toBe('Hämtad från Storgatan 1');
    expect(mapUrl(onTruck)).toBeNull();
    expect(mapUrl(container({ status: 'on_site', address: 'Storgatan 1', lat: 58.4, lng: 15.6 }))).toContain(encodeURIComponent('58.4,15.6'));
  });

  it('reads the container numbers that the job form writes', () => {
    const text = (service: string) => buildServiceInstructions(service, { ...emptyServiceDetails, containerId: 'C-024', returnContainerId: 'C-018' }, 'Ring först');
    expect(jobContainers('Container – utsättning', text('Container – utsättning'))).toEqual([{ number: 'C-024', action: 'delivered' }]);
    expect(jobContainers('Container – hämtning', text('Container – hämtning'))).toEqual([{ number: 'C-024', action: 'picked_up' }]);
    expect(jobContainers('Container – byte', text('Container – byte'))).toEqual([{ number: 'C-024', action: 'delivered' }, { number: 'C-018', action: 'picked_up' }]);
    expect(jobContainers('Budbil', 'Container-ID: C-024')).toEqual([]);
  });

  it('opens a scanned label after login for both roles', () => {
    expect(loginDestination('/c/abc', { role: 'driver', isPlatformAdmin: false })).toBe('/c/abc');
    expect(loginDestination('/c/abc', { role: 'admin', isPlatformAdmin: false })).toBe('/c/abc');
    expect(loginDestination('/c/abc', { role: null, isPlatformAdmin: false })).toBe('/admin');
  });

  it('puts six labels on each page', () => {
    const labels = numberSeries('C-001', 100).map((number, i) => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, number }));
    expect(createContainerLabels(labels, 'Åkeriet AB').getNumberOfPages()).toBe(17);
  });
});
