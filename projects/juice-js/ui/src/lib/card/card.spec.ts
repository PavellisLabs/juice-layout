import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere, expectTargetsAtLeast, installTokens, withPointer } from '../testing.spec';
import { JuiceCard } from './card';

@Component({
  imports: [JuiceCard],
  template: `
    <section juiceCard><h2>Bằng chứng</h2><p>Không có</p></section>
    <a juiceCard href="#healthy"><strong>12</strong> dịch vụ khoẻ mạnh</a>
  `,
})
class Host {}

describe('JuiceCard', () => {
  let f: ComponentFixture<Host>;
  const el = () => f.nativeElement as HTMLElement;

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('draws the card surface on any element', () => {
    const card = getComputedStyle(el().querySelector('section')!);
    expect(card.borderTopStyle).toBe('solid');
    expect(card.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  it('a link card shows the focus ring and keeps its targets', async () => {
    const link = el().querySelector<HTMLAnchorElement>('a')!;
    link.focus();
    expect(getComputedStyle(link).outlineStyle).toBe('solid');
    expectTargetsAtLeast(el(), 24);
    await withPointer('touch', () => expectTargetsAtLeast(el(), 44));
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});
