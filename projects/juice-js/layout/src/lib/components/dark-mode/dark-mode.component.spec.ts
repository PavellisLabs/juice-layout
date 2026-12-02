import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { DarkModeComponent } from './dark-mode.component';
import { resetTheme } from '../../testing.spec';

describe('DarkModeComponent', () => {
  let component: DarkModeComponent;
  let fixture: ComponentFixture<DarkModeComponent>;

  beforeEach(() => {
    resetTheme();
    TestBed.configureTestingModule({
      imports: [DarkModeComponent],
      providers: [provideTranslateService()]
    });
    fixture = TestBed.createComponent(DarkModeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });
  afterEach(resetTheme);

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('gives the toggle an accessible name (the tooltip is not one)', () => {
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-label')?.trim()).toMatch(/^Theme: \w+/);
  });

  it('cycles Adaptive, Light, Dark and applies each to the page', () => {
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(component.name()).toBe('Adaptive');
    button.click();
    fixture.detectChanges();
    expect(component.name()).toBe('Light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    button.click();
    fixture.detectChanges();
    expect(component.name()).toBe('Dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.body.classList).toContain('dark');
    expect(JSON.parse(localStorage.getItem('IS_DARK_MODE')!)).toBe('dark');
  });

  it('survives a stored theme that is not JSON', () => {
    resetTheme();
    localStorage.setItem('IS_DARK_MODE', 'dark');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [DarkModeComponent], providers: [provideTranslateService()] });
    expect(() => TestBed.createComponent(DarkModeComponent).detectChanges()).not.toThrow();
  });
});
