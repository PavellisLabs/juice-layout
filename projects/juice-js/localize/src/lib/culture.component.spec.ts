import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatePipe, TranslateDirective, provideTranslateService } from '@ngx-translate/core';

import { CultureComponent } from './culture.component';
import { LocalizeModule } from './localize.module';
import { LocalizeConfig } from './localize.config';

describe('CultureComponent', () => {
  let component: CultureComponent;
  let fixture: ComponentFixture<CultureComponent>;

  beforeEach(() => {
    
    TestBed.configureTestingModule({
      declarations: [CultureComponent],
      imports: [
        TranslatePipe,
        TranslateDirective,
        LocalizeModule
      ],
      providers:[
        provideTranslateService(),
        {
            provide: LocalizeConfig,
            useValue: {
              cultureApi: 'http://localhost:3000/cultures',
              localizeApi: 'http://localhost:3000/localize',
              submitMissing: true
            }
        }
      ]
    });
    fixture = TestBed.createComponent(CultureComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('is a juice-select named by its label, with no Material', () => {
    component.Cultures = [{ key: 'en', displayName: 'English' }, { key: 'vi', displayName: 'Tiếng Việt' }];
    component.label = 'Ngôn ngữ';
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('mat-select, .mat-mdc-select')).toBeNull();
    const trigger = el.querySelector<HTMLElement>('juice-select [role=combobox]')!;
    expect(trigger.getAttribute('aria-label')).toBe('Ngôn ngữ');
    trigger.click();
    fixture.detectChanges();
    const options = Array.from(document.querySelectorAll('.juice-select-panel juice-option')).map((o) => o.textContent!.trim());
    expect(options).toEqual(['English', 'Tiếng Việt']);
  });
});
