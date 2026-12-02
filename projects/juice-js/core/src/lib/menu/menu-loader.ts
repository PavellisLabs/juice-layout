
import { Injector, Type, createNgModule } from '@angular/core';
import { wrapIntoObservable} from './utils';
import { MENUS, MenuItem, Menus, CanDisplay } from './menu-item';
import { map } from 'rxjs/operators';
import { Observable, of,  firstValueFrom } from 'rxjs';
import { ROUTES, Route } from '@angular/router';

export interface DefaultExport<T> {
    default: T;
}

export async function loadChildren(menu: MenuItem, parentInjector: Injector, 
  tenant: string|null|undefined): Promise<void>
{
  if(menu.loaded){
    menu.injectTenant(tenant);
    return;
  }
  // console.debug("loadChildren", menu.rawRouterLink);
  if(!hasChildren(menu)){
    // A root page keeps its link as written; its other paths take the tenant, as a group's pages' do.
    menu.activePaths = menu.rawActivePaths.map(p => p.injectTenant(tenant));
    return;
  }
  await loadChildrenInternal(menu, parentInjector, tenant)
  .then(children => {
    if(children!=null){
      console.debug("loadedChildren", menu.rawRouterLink, children.map(c => c.rawRouterLink));
      menu.children = children;
      menu.injectTenant(tenant);
    }
    menu.loaded = true;
  })
  ;
}

async function loadChildrenInternal(menu: MenuItem, parentInjector: Injector, tenant: string|null|undefined)
: Promise<MenuItem[]>{
  
  var result: MenuItem[] = [];
  var children = await firstValueFrom(getChildren(menu, parentInjector, tenant));
  for(let child of children){
    if(hasChildren(child)){
      var sub = await loadChildrenInternal(child, parentInjector, tenant);
      // The nested group goes away and its pages take its place: they keep it out of the side menu if it was.
      if(child.inMenu === false){
        sub.forEach(s => s.inMenu = false);
      }
      if(sub.length > 0){
        result = result.concat(sub);
      }
    }else{
      result.push(child);
    }
  }
  
  return result.map(child => {
    child.rawRouterLink = menu.replaceChildRouterLink && menu.rawRouterLink ?
      ('/' + menu.rawRouterLink.trimSlash() + '/' + child.rawRouterLink.trimSlash()).trimEndSlash()
      : '/'+child.rawRouterLink.trimSlash();
    return child;
  });
}

function hasChildren(menu: MenuItem): boolean{
  return !((menu.children == null || menu.children.length==0) && !menu.loadChildren);
}

function getChildren(menu:MenuItem, parentInjector: Injector, tenant: string|null|undefined) 
  : Observable<MenuItem[]>{
  if(menu.loadChildren){
    return wrapIntoObservable(menu.loadChildren())
    .pipe(
      map(t => loadMenus(t, parentInjector))
    );
  }else{
    return of(menu.children.filter(m => safeFilterMenu(m, parentInjector)));
  }
}

function loadMenus(menusOrModule: Type<unknown>|Menus, parentInjector: Injector): MenuItem[] {
  
  if(Array.isArray(menusOrModule)){
    return menusOrModule.map(menu => new MenuItem(menu)).filter(m => safeFilterMenu(m, parentInjector));
  }
  const module = createNgModule(menusOrModule, parentInjector);
  const injector = module.injector;
  const menus = injector.get(MENUS, [], {optional: true, self: true}).flat();
  const routes = injector.get(ROUTES, [], {optional: true, self: true});
  var routeMenus = mapRouteMenu(routes);
  // console.debug("loadMenus", menus, routeMenus);
  return menus.map(menu => new MenuItem(menu)).concat(routeMenus)
    .filter(m => safeFilterMenu(m, injector));
}

/**
 * `filterMenu` contained to its own entry: a guard that cannot be resolved (NG0201) or throws hides that entry (fail closed) and is
 * logged, instead of failing the whole menu load.
 */
export function safeFilterMenu(menu: MenuItem, injector: Injector): boolean{
  try{
    return filterMenu(menu, injector);
  }catch(error){
    console.error(`Menu guard of '${menu.id}' failed; the entry is hidden`, error);
    return false;
  }
}

/**
 * Whether a menu item shows. `canDisplay` is a boolean, or a list whose entries are each either a `CanDisplay` service class (resolved from
 * the injector) or a plain function returning a boolean; every entry must say yes.
 *
 * Angular's `Type` is `Function`, so `instanceof Type` is true for an arrow function too: telling them apart that way sent plain functions
 * to the injector (NG0201, "No provider found for () => …"). A service is recognized by Angular's compiled metadata (`ɵprov`, `ɵfac`) or a
 * `canDisplay` method on its prototype; any other function is called.
 */
export function filterMenu(menu: MenuItem, injector: Injector): boolean{

  if(typeof menu.canDisplay === 'boolean' || menu.canDisplay instanceof Boolean){
    return menu.canDisplay.valueOf() as boolean;
  }
  const canDisplays = getCanDisplays(menu.canDisplay);

  return (canDisplays.length === 0 || canDisplays.every(
    (c: any) => {
      if(isCanDisplayService(c)){
        const service = injector.get<CanDisplay>(c as Type<CanDisplay>);
        return service.canDisplay();
      }else if(typeof c === 'function'){
        return !!c();
      }
      return true;
    }
  ))
}

function isCanDisplayService(c: any): boolean {
  return typeof c === 'function'
    && ('ɵprov' in c || 'ɵfac' in c || typeof c.prototype?.canDisplay === 'function');
}

function getCanDisplays(canDisplay: boolean|any[]): Array<any>{
  if(typeof canDisplay === 'boolean' || canDisplay instanceof Boolean){
    return [];
  }
  return Array.isArray(canDisplay) ? canDisplay : [];
}

export function mapRouteMenu(routes: Route[][]): MenuItem[]{
  return routes
    .map(route => route.filter(isMenu).map(r => {
          if(!r.data){
            r.data = {};
          }
          return MenuItem.fromRoute(r);
        })
      ).flatMap(m => m.map(r => r!));
}

export function isMenu(route: Route): boolean{
  return route.data && (route.data['menuDisplay'] || route.data['menuWrapper']);
}
