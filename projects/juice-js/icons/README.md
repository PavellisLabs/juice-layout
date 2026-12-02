# @juice-js/icons

Inline SVG icons for Juice apps, drawn from the `lucide` data package (peer dependency). Material-free.

```ts
import { Search, ChevronDown } from 'lucide';
import { provideJuiceIcons } from '@juice-js/icons';

providers: [provideJuiceIcons({ search: Search, 'chevron-down': ChevronDown })];
```

```html
<juice-icon name="search" />                          <!-- decorative: aria-hidden -->
<juice-icon name="search" size="20" label="Search" /> <!-- role=img + aria-label -->
```

Icons use `currentColor`. An unknown name renders nothing and logs a warning in dev mode. Register only the icons you use so the rest tree-shake away.
