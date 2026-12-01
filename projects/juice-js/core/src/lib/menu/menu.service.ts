import { Injectable, Injector, inject } from '@angular/core';
import { MENUS, MenuItem } from './menu-item';
import { Observable, of } from 'rxjs';
import { map, mergeMap } from 'rxjs/operators';
import { safeFilterMenu, loadChildren, mapRouteMenu } from './menu-loader';
import { TenantService } from '../tenant/tenant.service';
import { ROUTES, Route } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  routes: Route[][] = [];
  constructor(private injector: Injector, private tenantService: TenantService) { 
    this.routes = inject(ROUTES, {optional: true})??[];
  }

  getMenu():Observable<MenuItem[]>{
    var menus = this.injector.get(MENUS, [], {optional: true, self: true}).flat();
    var routeMenus = mapRouteMenu(this.routes);
    // console.debug("getMenu", menus, routeMenus, this.routes);
    return of(menus)
      .pipe(
        map(menus => menus.map(m => new MenuItem(m))),
        map(async menus => {
          let tenant: string|null|undefined;
          try{
            tenant = await this.tenantService.getTenantIdentifier();
          }catch(error){
            console.error('Menu: the tenant could not be resolved; links are built without it', error);
          }
          let menuItems = [];
          for(let menu of menus.concat(routeMenus)){
            // A root entry answers to its guards like a child does.
            // A route-menu wrapper root was never guarded at the root (only its children are), so it keeps showing.
            if(!menu.wrapper && !safeFilterMenu(menu, this.injector)){
              continue;
            }
            try{
              await loadChildren(menu, this.injector, tenant);
            }catch(error){
              console.error(`Menu children of '${menu.id}' failed to load; the entry is skipped`, error);
              continue;
            }
            // A group the guards left without a child is dropped, unless its header is a page of its own (it has a link).
            if(menu.grouping && !menu.hasChildren() && !menu.rawRouterLink){
              continue;
            }
            menuItems.push(menu);
          }
          return menuItems;
        }),
        mergeMap(menus => menus),
        map(menus => menus.sort((a,b) => (a.order ?? 0) - (b.order ?? 0)))
      );
  }

}
