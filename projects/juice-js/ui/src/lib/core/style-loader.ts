import { ApplicationRef, EnvironmentInjector, Type, createComponent, inject } from '@angular/core';

const loaded = new WeakMap<ApplicationRef, Set<Type<unknown>>>();

let counter = 0;

/** Next unique DOM id with the given prefix (unique per page, not per component). */
export function nextId(prefix: string): string {
  return `${prefix}-${++counter}`;
}

/**
 * Directives on native elements (`input[juiceInput]`) cannot own styles. This instantiates a hidden component whose
 * `ViewEncapsulation.None` styles Angular adds to the document once per application. Call it from an injection context.
 */
export function loadStyles(styleHost: Type<unknown>): void {
  const appRef = inject(ApplicationRef);
  const env = inject(EnvironmentInjector);
  let set = loaded.get(appRef);
  if (!set) loaded.set(appRef, (set = new Set()));
  if (set.has(styleHost)) return;
  set.add(styleHost);
  createComponent(styleHost, { environmentInjector: env });
}
