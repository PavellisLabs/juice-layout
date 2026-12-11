import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PageHeader } from './page-header.component';

describe('PageHeader', () => {
  @Component({
    standalone: true,
    imports: [PageHeader],
    template: `<jc-page-header title="Routes" subtitle="Who gets what" [crumbs]="[{ label: 'Alerts', link: ['/alerts'] }, { label: 'Notifications' }]"><button>Act</button></jc-page-header>`,
  })
  class Host {}

  @Component({ standalone: true, imports: [PageHeader], template: `<jc-page-header title="Plain"></jc-page-header>` })
  class PlainHost {}

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('renders crumbs, one h1, the subtitle and the projected actions', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('div.jc-page-header h1.jc-page-title').length).toBe(1);
    expect(el.querySelector('header')).toBeNull(); // no second banner landmark inside the content
    expect(el.querySelector('h1')!.textContent).toBe('Routes');
    expect(el.querySelectorAll('.jc-crumb').length).toBe(2);
    expect(el.querySelector('a.jc-crumb')!.getAttribute('href')).toBe('/alerts');
    expect(el.querySelectorAll('.jc-crumb-sep[aria-hidden="true"]').length).toBe(2);
    expect(el.querySelector('.jc-page-subtitle')!.textContent).toBe('Who gets what');
    expect(el.querySelector('.jc-page-header button')!.textContent).toBe('Act');
  });

  it('leaves no title attribute on the host (no native tooltip) and no subtitle or crumbs when not given', () => {
    const f = TestBed.createComponent(PlainHost);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('jc-page-header')!.hasAttribute('title')).toBeFalse();
    expect(el.querySelector('.jc-page-subtitle')).toBeNull();
    expect(el.querySelector('.jc-crumb')).toBeNull();
    expect(el.querySelector('h1')!.textContent).toBe('Plain');
  });
});
