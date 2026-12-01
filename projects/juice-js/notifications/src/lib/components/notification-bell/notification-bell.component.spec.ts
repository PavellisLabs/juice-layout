import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { FakeHub, ME, TENANT, counts, jwt, providers } from '../../testing.spec-helpers';
import { NotificationBellComponent } from './notification-bell.component';

describe('NotificationBellComponent', () => {
  async function bell(unread: number): Promise<HTMLButtonElement> {
    TestBed.configureTestingModule({
      imports: [NotificationBellComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), provideNoopAnimations()],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(NotificationBellComponent);
    fixture.detectChanges();
    http.match(`${ME}/inbox/counts`).forEach((r) => r.flush(counts(unread)));
    http.match((r) => r.url === `${ME}/inbox`).forEach((r) => r.flush([]));
    await fixture.whenStable();
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('button')!;
  }

  // axe label-content-name-mismatch (WCAG 2.5.3): the badge's text is drawn inside the button, so the name must contain it.
  it('names the button with the badge text it shows', async () => {
    const button = await bell(3);
    expect(button.getAttribute('aria-label')).toBe('Notifications 3 unread');
    expect(button.getAttribute('title')).toBe('Notifications 3 unread');
    expect(button.querySelector('.mat-badge-content')!.textContent!.trim()).toBe('3');
  });

  it('names the button with the capped badge text', async () => {
    const button = await bell(150);
    expect(button.getAttribute('aria-label')).toBe('Notifications 99+ unread');
  });

  it('is plain "Notifications" with nothing unread', async () => {
    const button = await bell(0);
    expect(button.getAttribute('aria-label')).toBe('Notifications');
  });
});
