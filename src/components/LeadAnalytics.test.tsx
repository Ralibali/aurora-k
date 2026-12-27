import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LeadForm } from './LeadForm';
import { DemoBookingModal } from './DemoBookingModal';
import { MobileConversionShell, StandaloneDemoPage } from './MobileConversionShell';
import { FormAnalyticsObserver } from './FormAnalyticsObserver';

const { insert, invoke, track, trackEvent } = vi.hoisted(() => ({
  insert: vi.fn(), invoke: vi.fn(), track: vi.fn(), trackEvent: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ insert }), functions: { invoke } },
}));
vi.mock('@/lib/track', () => ({ track }));

beforeEach(() => {
  vi.clearAllMocks();
  window.analyticsEvent = trackEvent;
  invoke.mockResolvedValue({ data: {}, error: null });
  history.replaceState({}, '', '/');
  // jsdom implements textContent but not the rendered innerText property.
  Object.defineProperty(document.body, 'innerText', { configurable: true, get: () => document.body.textContent || '' });
});
afterEach(cleanup);

const cases = [
  { source: 'lead_form', ids: ['lead-person', 'lead-company', 'lead-email'], renderForm: () => <LeadForm /> },
  { source: 'demo_modal', ids: ['demo-name', 'demo-company', 'demo-email'], renderForm: () => <DemoBookingModal open onOpenChange={() => {}} lang="sv" /> },
  { source: 'demo_modal', ids: ['demo-name', 'demo-company', 'demo-email'], renderForm: () => <DemoBookingModal open onOpenChange={() => {}} lang="en" /> },
  { source: 'standalone_demo', ids: ['standalone_demo-contactPerson', 'standalone_demo-companyName', 'standalone_demo-email'], renderForm: () => <StandaloneDemoPage /> },
  { source: 'mobile_demo', ids: ['mobile_demo-contactPerson', 'mobile_demo-companyName', 'mobile_demo-email'], renderForm: () => <MobileConversionShell /> },
];

function fillForm(testCase: typeof cases[number]) {
  render(<>{testCase.renderForm()}<FormAnalyticsObserver /></>);
  if (testCase.source === 'mobile_demo') fireEvent.click(screen.getByRole('button', { name: /Boka kostnadsfri demo/ }));
  const values = ['Test Person', 'Test Company', 'test@example.com'];
  testCase.ids.forEach((id, index) => fireEvent.change(document.getElementById(id)!, { target: { value: values[index] } }));
  return document.getElementById(testCase.ids[0])!.closest('form')!;
}

describe.each(cases)('confirmed lead analytics: $source', (testCase) => {
  it('records one outcome only after saving, independent of confirmation text or language', async () => {
    let resolveSave!: (result: { error: null }) => void;
    insert.mockReturnValueOnce(new Promise(resolve => { resolveSave = resolve; }));
    const form = fillForm(testCase);
    fireEvent.submit(form);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(trackEvent).not.toHaveBeenCalled();

    await act(async () => resolveSave({ error: null }));
    await waitFor(() => expect(trackEvent).toHaveBeenCalledTimes(2));
    expect(trackEvent).toHaveBeenCalledWith('Generate Lead', { props: { lead_source: testCase.source } });
    expect(trackEvent).toHaveBeenCalledWith('Demo Requested', { props: { source: testCase.source } });
    expect(trackEvent.mock.calls.filter(([event]) => event === 'Generate Lead')).toHaveLength(1);
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(track.mock.calls.some(([event]) => event === 'generate_lead' || event === 'lead_submit_success')).toBe(false);
  });

  it('does not record an outcome or send notification when saving fails', async () => {
    insert.mockResolvedValueOnce({ error: { message: 'Save failed' } });
    const form = fillForm(testCase);
    await act(async () => fireEvent.submit(form));
    expect(insert).toHaveBeenCalledTimes(1);
    expect(trackEvent).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('preserves the form and allows a retry after a network failure', async () => {
    insert.mockRejectedValueOnce(new Error('Network unavailable'));
    const form = fillForm(testCase);
    await act(async () => fireEvent.submit(form));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(document.getElementById(testCase.ids[2])).toHaveValue('test@example.com');
    expect(form.querySelector('button[type="submit"]')).not.toBeDisabled();
    expect(trackEvent).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();

    insert.mockResolvedValueOnce({ error: null });
    await act(async () => fireEvent.submit(form));
    await waitFor(() => expect(trackEvent).toHaveBeenCalledWith('Generate Lead', { props: { lead_source: testCase.source } }));
    expect(invoke).toHaveBeenCalledTimes(1);
  });
});

it('does not infer a new lead from thank-you text appearing on a page', async () => {
  const { rerender } = render(<FormAnalyticsObserver />);
  rerender(<><FormAnalyticsObserver /><p>Din intresseanmälan har landat. Bokningen är mottagen.</p></>);
  await act(async () => {});
  expect(track).not.toHaveBeenCalled();
  expect(trackEvent).not.toHaveBeenCalled();
});

describe.each(cases.filter(({ source }) => source === 'standalone_demo' || source === 'mobile_demo'))('optional lead source: $source', (testCase) => {
  it('keeps the referral and confirms just once when the server does not yet know the optional column', async () => {
    insert.mockResolvedValueOnce({ error: { code: 'PGRST204', message: "Could not find the 'heard_about' column of 'leads' in the schema cache" } })
      .mockResolvedValueOnce({ error: null });
    const form = fillForm(testCase);
    fireEvent.change(screen.getByLabelText('Hur hittade du oss? (valfritt)'), { target: { value: 'tips' } });
    await act(async () => fireEvent.submit(form));
    expect(insert).toHaveBeenCalledTimes(2);
    expect(insert.mock.calls[0][0].heard_about).toBe('tips');
    expect(insert.mock.calls[1][0]).not.toHaveProperty('heard_about');
    expect(insert.mock.calls[1][0].message).toContain('Hittade oss via: Tips från någon');
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(trackEvent.mock.calls.filter(([event]) => event === 'Generate Lead')).toHaveLength(1);
  });

  it.each([['PGRST204', 'company_name'], ['42501', 'heard_about'], ['504', 'heard_about']])('never repeats unrelated or uncertain failures (%s)', async (code, message) => {
    insert.mockResolvedValueOnce({ error: { code, message } });
    const form = fillForm(testCase);
    fireEvent.change(screen.getByLabelText('Hur hittade du oss? (valfritt)'), { target: { value: 'tips' } });
    await act(async () => fireEvent.submit(form));
    expect(insert).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(invoke).not.toHaveBeenCalled();
  });

  it.each([null, 'tips'] as const)('submits with source %s', async (value) => {
    insert.mockResolvedValueOnce({ error: null });
    const form = fillForm(testCase);
    const field = screen.getByLabelText('Hur hittade du oss? (valfritt)', { exact: true });
    expect(field).toHaveValue('');
    expect(field).not.toBeRequired();
    if (value) fireEvent.change(field, { target: { value } });
    await act(async () => fireEvent.submit(form));

    expect(insert).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledTimes(1);
    const [payload] = insert.mock.calls[0];
    const [, notification] = invoke.mock.calls[0];
    if (value) {
      expect(payload.heard_about).toBe(value);
      expect(notification.body.templateData.message).toContain('Hittade oss via: Tips från någon');
    } else {
      expect(payload).not.toHaveProperty('heard_about');
      expect(notification.body.templateData.message).not.toContain('Hittade oss via:');
    }
    expect(payload.message).not.toContain('Hittade oss via:');
    expect(trackEvent.mock.calls.flatMap(([, event]) => Object.values(event.props))).not.toContain(value);
  });
});

it.each([
  ['amne=tidrapportering', true],
  ['', false],
  ['amne=annat', false],
  ['amne=tidrapportering&amne=annat', false],
  ['amne=annat&amne=tidrapportering', false],
  ['amne=tidrapportering&amne=tidrapportering', false],
  ['amne=tidrapportering&amne=', false],
] as const)('märker bara ett entydigt demoämne för frågesträngen %s', async (query, expectedTopic) => {
  const params = new URLSearchParams(query);
  params.set('start', '23:14');
  params.set('kund', 'Fiktiv');
  history.replaceState({}, '', `/boka-demo?${params}`);
  insert.mockResolvedValueOnce({ error: null });
  const form = fillForm(cases.find(item => item.source === 'standalone_demo')!);
  expect(Boolean(screen.queryByText(/Vi går igenom tidrapportering/))).toBe(expectedTopic);
  fireEvent.submit(form);
  await waitFor(() => expect(invoke).toHaveBeenCalledOnce());
  const message = insert.mock.calls[0][0].message;
  expect(message.includes('tidrapportering')).toBe(expectedTopic);
  expect(message).not.toContain('23:14');
  expect(message).not.toContain('Fiktiv');
  expect(message).not.toContain('annat');
  expect(invoke.mock.calls[0][1].body.templateData.message).toBe(message);
});
