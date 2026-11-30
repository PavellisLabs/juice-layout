import { Injectable, Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { MenuItem, CanDisplay } from './menu-item';
import { filterMenu } from './menu-loader';

@Injectable({ providedIn: 'root' })
class AllowService implements CanDisplay {
  canDisplay(): boolean { return true; }
}

@Injectable({ providedIn: 'root' })
class DenyService implements CanDisplay {
  canDisplay(): boolean { return false; }
}

function item(canDisplay: any): MenuItem {
  return new MenuItem({ id: 'x', label: 'X', canDisplay } as any);
}

describe('filterMenu', () => {
  let injector: Injector;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    injector = TestBed.inject(Injector);
  });

  // NG0201 (Juice.Notifications 0.2.0-alpha.73): Angular's Type is Function, so an arrow function was taken for a service and injected.
  it('calls a plain arrow function instead of injecting it', () => {
    expect(filterMenu(item([() => true]), injector)).toBeTrue();
    expect(filterMenu(item([() => false]), injector)).toBeFalse();
  });

  it('calls a plain function declaration', () => {
    function allow() { return true; }
    function deny() { return false; }
    expect(filterMenu(item([allow]), injector)).toBeTrue();
    expect(filterMenu(item([deny]), injector)).toBeFalse();
  });

  it('resolves a CanDisplay service class from the injector', () => {
    expect(filterMenu(item([AllowService]), injector)).toBeTrue();
    expect(filterMenu(item([DenyService]), injector)).toBeFalse();
  });

  it('needs every entry to say yes, services and functions mixed', () => {
    expect(filterMenu(item([AllowService, () => true]), injector)).toBeTrue();
    expect(filterMenu(item([AllowService, () => false]), injector)).toBeFalse();
    expect(filterMenu(item([() => true, DenyService]), injector)).toBeFalse();
  });

  it('honours a boolean, primitive or boxed', () => {
    expect(filterMenu(item(true), injector)).toBeTrue();
    expect(filterMenu(item(false), injector)).toBeFalse();
    expect(filterMenu(item(new Boolean(false)), injector)).toBeFalse();
  });

  it('shows an item with no guards', () => {
    expect(filterMenu(item([]), injector)).toBeTrue();
    expect(filterMenu(item(undefined), injector)).toBeTrue();
  });
});
