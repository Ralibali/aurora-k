import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FreightTemplateForm } from './FreightTemplateForm';
import { createTemplatePdf } from './template-pdf';
import { buildTemplate } from './templates';

const mock = vi.hoisted(() => ({ save: vi.fn(), track: vi.fn() }));
vi.mock('@/lib/track', () => ({ track: mock.track }));
vi.mock('./template-pdf', async original => {
  const actual = await original<typeof import('./template-pdf')>();
  return { ...actual, createTemplatePdf: vi.fn((data: Parameters<typeof actual.createTemplatePdf>[0]) => {
    const doc = actual.createTemplatePdf(data);
    doc.save = mock.save;
    return doc;
  }) };
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const text = (doc: ReturnType<typeof createTemplatePdf>) => doc.output();

describe('freight templates', () => {
  it('leaves room for every fact required by section 9 of the Swedish act', () => {
    const data = buildTemplate('fraktsedel', {}, []);
    const labels = [...data.fields, ...data.notes].map(([label]) => label).join(' ');
    for (const word of ['Avsändare', 'Fraktförare', 'Mottagare', 'Ort där godset tas emot', 'Dag då godset', 'Bestämmelseort', 'Farligt gods']) expect(labels).toContain(word);
    expect(data.goods.head).toEqual(expect.arrayContaining(['Antal kollin', 'Märke och nummer']));
    expect(data.goods.rows).toHaveLength(5);
    expect(data.signatures).toContain('Fraktförare');
  });

  it.each(['fraktsedel', 'foljesedel'] as const)('fits a blank %s on one sheet', kind => {
    expect(createTemplatePdf(buildTemplate(kind, {}, [])).getNumberOfPages()).toBe(1);
  });

  it('puts long Swedish text and many rows on numbered pages', () => {
    const rows = Array.from({ length: 30 }, (_, i) => [`A${i}`, 'Gipsskiva å ä ö '.repeat(7), '1', '1', '5']);
    const doc = createTemplatePdf(buildTemplate('foljesedel', { sender: 'Åkeri & Söner → AB\n'.repeat(20) }, rows));
    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
    expect(text(doc)).toContain('Sida 2 av');
  });

  it('downloads what the visitor wrote and never sends it to analytics', async () => {
    render(<FreightTemplateForm kind="fraktsedel" />);
    fireEvent.change(screen.getByLabelText('Avsändare', { selector: 'textarea' }), { target: { value: 'Hemliga Bygg AB' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lägg till rad' }));
    fireEvent.change(screen.getAllByLabelText('Antal kollin')[1], { target: { value: '6' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ladda ner ifylld PDF' }));
    await waitFor(() => expect(mock.save).toHaveBeenCalledWith('Fraktsedel-mall.pdf'));
    const data = vi.mocked(createTemplatePdf).mock.calls[0][0];
    expect(data.fields[0]).toEqual(['Avsändare', 'Hemliga Bygg AB']);
    expect(data.goods.rows).toEqual([['6', '', '', '']]);
    expect(JSON.stringify(mock.track.mock.calls)).not.toContain('Hemliga');
  });

  it('keeps the form when the visitor asks for a blank sheet', async () => {
    render(<FreightTemplateForm kind="foljesedel" />);
    const order = screen.getByLabelText('Ordernummer');
    fireEvent.change(order, { target: { value: '1042' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ladda ner tom mall' }));
    await waitFor(() => expect(mock.save).toHaveBeenCalled());
    expect(JSON.stringify(vi.mocked(createTemplatePdf).mock.calls[0][0])).not.toContain('1042');
    expect(order).toHaveValue('1042');
  });
});
