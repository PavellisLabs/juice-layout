import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslatePipe, TranslateDirective, provideTranslateService } from '@ngx-translate/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DarkModeComponent } from './dark-mode.component';

describe('DarkModeComponent', () => {
  let component: DarkModeComponent;
  let fixture: ComponentFixture<DarkModeComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [DarkModeComponent],
      imports: [
        TranslatePipe,
        TranslateDirective,
        MatIconModule,
        MatTooltipModule
      ],
      providers: [provideTranslateService()]
    });
    fixture = TestBed.createComponent(DarkModeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('gives the toggle an accessible name (the tooltip is not one)', () => {
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-label')?.trim()).toMatch(/^Theme: \w+/);
  });

  it('survives a stored theme that is not JSON', () => {
    localStorage.setItem('IS_DARK_MODE', 'dark');
    try {
      expect(() => TestBed.createComponent(DarkModeComponent)).not.toThrow();
    } finally {
      localStorage.removeItem('IS_DARK_MODE');
      document.body.classList.remove('dark');
    }
  });
});
