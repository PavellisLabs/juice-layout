import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { JuiceResponsive } from '@juice-js/ui';
import { FakeHub, ME, TENANT, counts, jwt, providers } from '../../testing.spec-helpers';
import { NotificationBellComponent } from './notification-bell.component';

/** A JuiceResponsive with the viewport fixed: a phone, or a desktop. */
function responsive(mobile: boolean) {
  return {
    mobile: signal(mobile), tablet: signal(false), desktop: signal(!mobile), wide: signal(false),
    size: signal(mobile ? 'mobile' : 'desktop'), pointer: signal(mobile ? 'touch' : 'fine'), hybrid: signal(false),
  };
}

describe('NotificationBellComponent', () => {
  let fixture: ComponentFixture<NotificationBellComponent>;
  let viewport: ReturnType<typeof responsive>;

  async function bell(unread: number, mobile = false): Promise<HTMLButtonElement> {
    TestBed.configureTestingModule({
      imports: [NotificationBellComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), { provide: JuiceResponsive, useValue: (viewport = responsive(mobile)) }],
    });
    const http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NotificationBellComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    http.match(`${ME}/inbox/counts`).forEach((r) => r.flush(counts(unread)));
    http.match((r) => r.url === `${ME}/inbox`).forEach((r) => r.flush([]));
    await fixture.whenStable();
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('button')!;
  }

  afterEach(() => {
    fixture?.destroy();
    fixture?.nativeElement.remove();
    document.querySelectorAll('.cdk-overlay-container, .juice-inbox-popover').forEach((e) => e.remove());
  });

  // WCAG 2.5.3: the count is drawn on the button, so the name contains it; the drawn count itself is hidden from screen readers.
  it('names the button with the count it shows, and hides the drawn count', async () => {
    const button = await bell(3);
    expect(button.getAttribute('aria-label')).toBe('Notifications 3 unread');
    const count = button.querySelector('juice-count')!;
    expect(count.textContent!.trim()).toBe('3');
    expect(count.getAttribute('aria-hidden')).toBe('true');
    expect(button.querySelector('mat-icon, .mat-badge-content')).toBeNull();
    // Named once: a title with the same text, no tooltip description repeating it.
    expect(button.getAttribute('title')).toBe('Notifications 3 unread');
    expect(button.hasAttribute('aria-describedby')).toBeFalse();
  });

  it('names the button with the capped count', async () => {
    const button = await bell(150);
    expect(button.getAttribute('aria-label')).toBe('Notifications 99+ unread');
    expect(button.querySelector('juice-count')!.textContent!.trim()).toBe('99+');
  });

  it('is plain "Notifications" with nothing unread, and draws no count', async () => {
    const button = await bell(0);
    expect(button.getAttribute('aria-label')).toBe('Notifications');
    expect(getComputedStyle(button.querySelector('juice-count')!).display).toBe('none');
  });

  it('on a desktop opens a labelled panel under the bell, moves the focus into it, and Escape closes it back to the bell', async () => {
    const button = await bell(2);
    expect(button.getAttribute('aria-haspopup')).toBe('true');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const surface = document.querySelector<HTMLElement>('.juice-inbox-popover__surface')!;
    expect(surface).not.toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(surface.id);
    // One landmark: the panel's section, named by its title (the surface is not a second "Notifications" region).
    expect(surface.hasAttribute('role')).toBeFalse();
    const region = surface.querySelector<HTMLElement>('section')!;
    expect(document.getElementById(region.getAttribute('aria-labelledby')!)!.textContent!.trim()).toBe('Notifications');
    expect(document.activeElement).toBe(region);
    expect(surface.querySelector('.inbox-close')).toBeNull(); // the panel closes from outside: Escape, a click away, the bell
    const escapeTarget = region;

    escapeTarget.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('.juice-inbox-popover__surface')).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it('a click on the bell again closes the panel', async () => {
    const button = await bell(1);
    button.click();
    fixture.detectChanges();
    button.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('.juice-inbox-popover__surface')).toBeNull();
  });

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
  }
  const panels = () => document.querySelectorAll('.juice-inbox-popover__surface, .juice-dialog--fullscreen').length;

  it('a desktop panel open when the viewport becomes a phone closes, back to the bell: never two forms', async () => {
    const button = await bell(1);
    button.click();
    await settle();
    expect(panels()).toBe(1);
    viewport.mobile.set(true);
    viewport.desktop.set(false);
    await settle();
    expect(panels()).toBe(0);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it('a phone dialog open when the viewport becomes a desktop closes, back to the bell: never two forms', async () => {
    const button = await bell(1, true);
    button.focus();
    button.click();
    await settle();
    expect(panels()).toBe(1);
    viewport.mobile.set(false);
    viewport.desktop.set(true);
    await settle();
    expect(panels()).toBe(0);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it('on a phone opens the inbox full screen, a dialog with a close button that returns the focus to the bell', async () => {
    const button = await bell(1, true);
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    button.focus();
    button.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const pane = document.querySelector<HTMLElement>('.juice-dialog--fullscreen')!;
    expect(pane).not.toBeNull();
    // Named as the inbox, not with a snapshot of the bell's count.
    expect(pane.querySelector('[role=dialog]')!.getAttribute('aria-label')).toBe('Notifications');
    const close = pane.querySelector<HTMLButtonElement>('[data-testid=inbox-close]')!;
    expect(close.getAttribute('aria-label')).toBe('Close');
    close.click();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(document.querySelector('.juice-dialog--fullscreen')).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });
});
