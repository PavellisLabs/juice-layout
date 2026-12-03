import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { FakeHub, ME, TENANT, axeEverywhere, jwt, materialLeft, providers } from '../../testing.spec-helpers';
import { PreferencesComponent } from './preferences.component';

const settled = () => new Promise((resolve) => setTimeout(resolve));

describe('PreferencesComponent', () => {
  it('draws the preferences and quiet hours with juice controls, every one named, and passes axe', async () => {
    TestBed.configureTestingModule({ imports: [PreferencesComponent], providers: providers(new FakeHub(), jwt({ platform_tenant: TENANT })) });
    const fixture = TestBed.createComponent(PreferencesComponent);
    document.body.appendChild(fixture.nativeElement);
    try {
      const http = TestBed.inject(HttpTestingController);
      fixture.detectChanges();
      http.expectOne(`${ME}/preferences`).flush([{ category: 'alerts', channel: 'email', mode: 'off' }]);
      http.expectOne(ME).flush({ id: 'ann', source: 's', externalId: 'ann', name: 'Ann', locale: 'vi', timeZone: 'Asia/Ho_Chi_Minh',
        quietHours: { days: ['mon'], start: '22:00', end: '07:00', timeZone: 'Asia/Ho_Chi_Minh' } });
      await settled();
      fixture.detectChanges();
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;

      expect(materialLeft(el)).toEqual([]);
      expect(el.querySelectorAll('juice-select').length).toBe(2);
      expect(el.querySelector<HTMLInputElement>('input[juiceInput]')!.value).toBe('alerts');
      expect(el.querySelector('input[juiceSwitch]')!.getAttribute('role')).toBe('switch');
      expect(el.querySelectorAll('input[juiceCheckbox]').length).toBe(7);
      expect(el.querySelectorAll('juice-field').length).toBe(3);
      expect(await axeEverywhere(() => [el])).toEqual([]);
    } finally {
      fixture.nativeElement.remove();
    }
  });
});
