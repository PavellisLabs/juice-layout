import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { FakeHub, ME, TENANT, axeEverywhere, jwt, materialLeft, providers } from '../../testing.spec-helpers';
import { ContactPointsComponent } from './contact-points.component';

const settled = () => new Promise((resolve) => setTimeout(resolve));
const point = (id: string, verified: boolean, health: 'ok' | 'failed' = 'ok') => ({
  id, channel: 'email', address: `${id}@example.com`, verified, verifiedAt: null, verifiedBy: null, health, healthReason: null, createdAt: 'x',
});

describe('ContactPointsComponent', () => {
  it('lists the addresses with juice controls, every one named, and passes axe', async () => {
    TestBed.configureTestingModule({ imports: [ContactPointsComponent], providers: providers(new FakeHub(), jwt({ platform_tenant: TENANT })) });
    const fixture = TestBed.createComponent(ContactPointsComponent);
    document.body.appendChild(fixture.nativeElement);
    try {
      const http = TestBed.inject(HttpTestingController);
      fixture.detectChanges();
      http.expectOne(`${ME}/contact-points`).flush([point('ann', true), point('old', false, 'failed')]);
      await settled();
      fixture.detectChanges();
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;

      expect(materialLeft(el)).toEqual([]);
      expect(el.querySelectorAll('.contact-point').length).toBe(2);
      expect(el.querySelector('.contact-point-state.verified juice-icon')).not.toBeNull();
      const remove = el.querySelectorAll<HTMLButtonElement>('button[juiceIconButton]');
      expect(Array.from(remove).every((b) => b.getAttribute('aria-label') === 'Remove')).toBeTrue();
      expect(el.querySelector('juice-field label')!.textContent!.trim()).toBe('Add an email address');
      expect(await axeEverywhere(() => [el])).toEqual([]);
    } finally {
      fixture.nativeElement.remove();
    }
  });
});
