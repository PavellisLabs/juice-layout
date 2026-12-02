/** The side menu's rows, shared by the menu and its groups (global: ViewEncapsulation.None, all under `.juice-nav`). */
export const NAV_STYLES = `
  .juice-nav, .juice-nav ul { list-style: none; margin: 0; padding: 0; }
  .juice-nav { padding: var(--juice-space-2) 0; }
  .juice-nav li { margin: 0; }
  .juice-nav__item {
    box-sizing: border-box;
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--juice-space-3);
    width: 100%;
    min-height: var(--juice-sidebar-item-height);
    padding: 0 var(--juice-space-4) 0 calc(var(--juice-space-4) + var(--juice-space-1));
    border: 0;
    background: transparent;
    color: var(--juice-sidebar-fg);
    font: inherit;
    font-size: var(--juice-text-sm);
    text-align: start;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
  }
  .juice-nav__item:hover { background: var(--juice-sidebar-item-hover-bg); color: var(--juice-color-text); }
  .juice-nav__item.active { background: var(--juice-sidebar-item-active-bg); color: var(--juice-sidebar-item-active-fg);
    font-weight: var(--juice-weight-medium); }
  .juice-nav__item.active::before { content: ''; position: absolute; left: 0; top: 20%; bottom: 20%; width: 3px;
    border-radius: var(--juice-radius-full); background: var(--juice-color-accent); }
  .juice-nav__item:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: -2px; }
  .juice-nav__item > juice-icon { color: inherit; }
  .juice-nav__label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .juice-nav__chevron { margin-left: auto; transition: transform var(--juice-duration-fast) var(--juice-ease-standard); }
  .juice-nav-group--open > .juice-nav-group__header .juice-nav__chevron { transform: rotate(180deg); }
  .juice-nav-group__header { display: flex; align-items: stretch; }
  .juice-nav-group__header > a.juice-nav__item { flex: 1 1 auto; min-width: 0; }
  .juice-nav-group__toggle { width: auto; flex: none; padding: 0 var(--juice-space-3); }
  .juice-nav-group__children .juice-nav__item { font-size: var(--juice-text-sm); }
  .juice-nav--expanded .juice-nav-group__children .juice-nav__item { padding-left: calc(var(--juice-space-4) * 2 + var(--juice-space-2)); }
  .juice-nav-group__children[hidden] { display: none; }
  .juice-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%);
    white-space: nowrap; border: 0; }
`;
