import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PlaceDetailsEditor, { PlaceDoctorsEditor } from './PlaceEditor';

const place = {
  id: 'p1',
  display: { name: false, address: false, description: false, website: false, phone: true, hours: false, doctors: 'google' },
  manual: { name: null, phone: '555-123-4567', hours: [] },
  scraped: {
    name: 'Google Derm',
    address: '1 Main St',
    city: 'Austin',
    hours: [{ day_of_week: 1, open_time: '08:00', close_day_of_week: 1, close_time: '17:00' }],
  },
  dermatologists: [
    { id: 'a', npi: '1111111111', name: 'Dr. High', source: 'scraped', confidence: 'high' },
    { id: 'manual-1', name: 'Dr. Added', source: 'manual', confidence: 'high', link_id: 1 },
  ],
};
const editor = { busy: null };

// The opening tag of one switch button, found by the switch's label.
function button(html, group, text) {
  const start = html.indexOf(`aria-label="${group} shown to visitors"`);
  expect(start).toBeGreaterThan(-1);
  const scope = html.slice(start, html.indexOf('</div>', start));
  return scope.match(new RegExp(`<button[^>]*>(?=${text}</button>)`))[0];
}

describe('PlaceDetailsEditor switches', () => {
  const html = renderToStaticMarkup(<PlaceDetailsEditor place={place} editor={editor} />);

  it('has a Google | Custom switch per field and shows Google values', () => {
    for (const label of ['Name', 'Address', 'Description', 'Website', 'Phone', 'Opening hours']) {
      expect(button(html, label, 'Google')).toContain('aria-pressed');
    }
    expect(html).toContain('Google Derm');
    expect(html).toContain('8:00 AM – 5:00 PM');
    expect(html).not.toContain('Manual');
  });

  it('marks the active side and disables Custom without a saved value', () => {
    expect(button(html, 'Phone', 'Custom')).toContain('aria-pressed="true"');
    expect(button(html, 'Phone', 'Custom')).not.toContain('disabled');
    expect(button(html, 'Name', 'Google')).toContain('aria-pressed="true"');
    expect(button(html, 'Name', 'Custom')).toContain('disabled');
    expect(button(html, 'Address', 'Custom')).toContain('disabled');
    expect(button(html, 'Opening hours', 'Custom')).toContain('disabled');
  });
});

describe('PlaceDoctorsEditor switch', () => {
  const render = (doctors) =>
    renderToStaticMarkup(
      <PlaceDoctorsEditor place={{ ...place, display: { doctors } }} editor={editor} />
    );

  it('is three-way and marks who is shown', () => {
    const html = render('custom');
    expect(button(html, 'Doctors', 'Custom')).toContain('aria-pressed="true"');
    expect(button(html, 'Doctors', 'Both')).not.toContain('disabled');
    expect(html.match(/Shown on public page/g)).toHaveLength(1);
    expect(html.match(/Hidden from public page/g)).toHaveLength(1);
    expect(render('both').match(/Shown on public page/g)).toHaveLength(2);
  });

  it('disables Custom and Both without an added doctor', () => {
    const html = renderToStaticMarkup(
      <PlaceDoctorsEditor place={{ ...place, dermatologists: [] }} editor={editor} />
    );
    expect(button(html, 'Doctors', 'Custom')).toContain('disabled');
    expect(button(html, 'Doctors', 'Both')).toContain('disabled');
  });
});

describe('PlaceDetailsEditor rows', () => {
  const shown = { ...place, name: 'Google Derm', phone: '555-123-4567' };
  const html = renderToStaticMarkup(<PlaceDetailsEditor place={shown} editor={editor} />);

  it('lists each field closed, with what visitors see and its source', () => {
    expect(html.match(/<details/g)).toHaveLength(6);
    expect(html).not.toContain('<details class="pe-row" open');
    const summaries = html.match(/<summary.*?<\/summary>/g).join('');
    expect(summaries).toContain('555-123-4567');
    expect(summaries).toContain('Mon 8:00 AM – 5:00 PM');
    expect(summaries).not.toContain('<h');
  });
});
