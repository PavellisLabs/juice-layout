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

  async function bell(unread: number, mobile = false): Promise<HTMLButtonElement> {
    TestBed.configureTestingModule({
      imports: [NotificationBellComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), { provide: JuiceResponsive, useValue: responsive(mobile) }],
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
    const region = document.querySelector<HTMLElement>('.juice-inbox-popover__surface')!;
    expect(region).not.toBeNull();
    expect(region.getAttribute('role')).toBe('region');
    expect(region.getAttribute('aria-label')).toBe('Notifications');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(region.id);
    expect(region.contains(document.activeElement)).toBeTrue();
    expect(region.querySelector('.inbox-close')).toBeNull(); // the panel closes from outside: Escape, a click away, the bell

    region.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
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

  it('on a phone opens the inbox full screen, a dialog with a close button that returns the focus to the bell', async () => {
    const button = await bell(1, true);
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    button.focus();
    button.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const pane = document.querySelector<HTMLElement>('.juice-dialog--fullscreen')!;
    expect(pane).not.toBeNull();
    expect(pane.querySelector('[role=dialog]')).not.toBeNull();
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
