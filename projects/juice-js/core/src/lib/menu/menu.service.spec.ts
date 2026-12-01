import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { MENUS, Menu, CanDisplay } from './menu-item';
import { MenuService } from './menu.service';
import { TenantService } from '../tenant/tenant.service';

@Injectable({ providedIn: 'root' })
class AllowService implements CanDisplay {
  canDisplay(): boolean { return true; }
}

@Injectable({ providedIn: 'root' })
class DenyService implements CanDisplay {
  canDisplay(): boolean { return false; }
}

function leaf(id: string, canDisplay?: any[]): Menu {
  return { id, label: id, routerLink: id, canDisplay } as Menu;
}

describe('MenuService', () => {
  function setup(menus: Menu[]): MenuService {
    TestBed.configureTestingModule({
      providers: [
        { provide: MENUS, useValue: menus, multi: true },
        { provide: TenantService, useValue: { getTenantIdentifier: async () => null } },
      ]
    });
    return TestBed.inject(MenuService);
  }
  const ids = async (service: MenuService) => (await firstValueFrom(service.getMenu())).map(m => m.id);

  it('should be created', () => {
    expect(setup([])).toBeTruthy();
  });

  it('drops a root entry whose guard denies', async () => {
    const service = setup([leaf('a', [AllowService]), leaf('b', [DenyService])]);
    expect(await ids(service)).toEqual(['a']);
  });

  it('keeps a plain link without children', async () => {
    expect(await ids(setup([leaf('a')]))).toEqual(['a']);
  });

  it('drops a group whose children are all denied', async () => {
    const service = setup([{ id: 'g', label: 'G', routerLink: '', children: [leaf('x', [DenyService]), leaf('y', [() => false])] } as Menu]);
    expect(await ids(service)).toEqual([]);
  });

  it('keeps a group with one allowed child, and only that child', async () => {
    const service = setup([{ id: 'g', label: 'G', routerLink: '', children: [leaf('x', [DenyService]), leaf('y', [AllowService])] } as Menu]);
    const menu = await firstValueFrom(service.getMenu());
    expect(menu.map(m => m.id)).toEqual(['g']);
    expect(menu[0].children.map(c => c.id)).toEqual(['y']);
  });

  it('drops a group whose nested group has only denied children', async () => {
    const nested = { id: 'n', label: 'N', routerLink: 'n', children: [leaf('x', [DenyService])] } as Menu;
    const service = setup([{ id: 'g', label: 'G', routerLink: '', children: [nested] } as Menu]);
    expect(await ids(service)).toEqual([]);
  });

  it('drops a group whose loadChildren yields only denied children', async () => {
    const service = setup([{ id: 'g', label: 'G', routerLink: '', loadChildren: () => [leaf('x', [DenyService])] } as Menu]);
    expect(await ids(service)).toEqual([]);
  });

  it('keeps a group with its own link when its children are all denied', async () => {
    const service = setup([{ id: 'g', label: 'G', routerLink: 'g', children: [leaf('x', [DenyService])] } as Menu]);
    expect(await ids(service)).toEqual(['g']);
  });

  it('drops a group with its own link when its own guard denies', async () => {
    const service = setup([{ id: 'g', label: 'G', routerLink: 'g', canDisplay: [DenyService], children: [leaf('x')] } as Menu]);
    expect(await ids(service)).toEqual([]);
  });
});
