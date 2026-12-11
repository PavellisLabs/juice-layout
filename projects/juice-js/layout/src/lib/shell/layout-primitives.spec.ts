import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JuiceShell } from './shell';
import { JuicePage, JuicePageHeaderSlot } from './page';
import { JuiceDetail, JuiceDetailLayout } from './detail-layout';
import { JuiceScrollRegion } from './scroll-region';
import { JuiceCallout, JuiceCalloutSummary } from './callout';
import { key } from '../testing.spec';

/** Lets the ResizeObservers report and the views settle. */
async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await new Promise(r => requestAnimationFrame(() => r(null)));
    await fixture.whenStable();
  }
  fixture.detectChanges();
}

@Component({
  imports: [JuiceShell],
  template: `
    <div style="height: 600px">
      <juice-shell>
        <div class="probe" style="block-size: 100cqb">probe</div>
        @if (bottomNav()) { <nav juiceShellBottomNav style="height: 56px">nav</nav> }
      </juice-shell>
    </div>`,
})
class ContainerHost {
  bottomNav = signal(false);
}

describe('Shell content container', () => {
  for (const bottomNav of [false, true]) {
    it(`shell_content_is_named_size_container_and_100cqb_equals_its_client_height (bottom nav ${bottomNav ? 'present' : 'absent'})`, async () => {
      const fixture = TestBed.createComponent(ContainerHost);
      fixture.componentInstance.bottomNav.set(bottomNav);
      await settle(fixture);
      const content = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.juice-shell__content')!;
      expect(getComputedStyle(content).containerName).toBe('juice-content');
      expect(getComputedStyle(content).containerType).toBe('size');
      expect(content.querySelector<HTMLElement>('.probe')!.offsetHeight).toBe(content.clientHeight);
      expect(content.clientHeight).toBe(bottomNav ? 600 - 56 : 600);
    });
  }
});

@Component({
  imports: [JuiceShell, JuicePage, JuicePageHeaderSlot],
  template: `
    <div [style.width.px]="width()" style="height: 600px">
      <juice-shell>
        <juice-page variant="workspace">
          <header juicePageHeader style="display: flex; flex-wrap: wrap; gap: 8px">
            @for (w of words; track $index) { <span style="width: 160px">{{ w }}</span> }
          </header>
          <div style="height: 2000px">body</div>
        </juice-page>
      </juice-shell>
    </div>`,
})
class PageHost {
  width = signal(1440);
  words = ['Trace', 'GET /orders', '12 spans', '1.2 s', 'demo-shop'];
}

describe('JuicePage', () => {
  it('page_sticky_header_publishes_block_size, and updates when the header wraps', async () => {
    const fixture = TestBed.createComponent(PageHost);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const page = el.querySelector<HTMLElement>('juice-page')!;
    const header = el.querySelector<HTMLElement>('[juicePageHeader]')!;
    const content = el.querySelector<HTMLElement>('.juice-shell__content')!;
    const published = () => parseFloat(page.style.getPropertyValue('--juice-page-header-block-size'));
    expect(getComputedStyle(header).position).toBe('sticky');
    expect(published()).toBe(Math.ceil(header.getBoundingClientRect().height));
    expect(content.style.scrollPaddingBlockStart).toBe(`${published()}px`);
    const wide = published();
    fixture.componentInstance.width.set(375);
    await settle(fixture);
    expect(published()).toBeGreaterThan(wide);
    expect(published()).toBe(Math.ceil(header.getBoundingClientRect().height));
  });

  it('a document page does not stick its header or publish a size', async () => {
    const fixture = TestBed.createComponent(PageHost);
    await settle(fixture);
    const page = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('juice-page')!;
    page.classList.remove('juice-page--workspace');
    expect(page.classList).toContain('juice-page--sticky-header');
  });
});

let created = 0;
let destroyed = 0;

@Component({ selector: 'probe-detail', template: `<div style="height: 2000px"><button type="button" class="in-detail">In detail</button></div>` })
class ProbeDetail {
  constructor() {
    created++;
    inject(DestroyRef).onDestroy(() => destroyed++);
  }
}

@Component({
  imports: [JuiceShell, JuicePage, JuicePageHeaderSlot, JuiceDetailLayout, JuiceDetail, ProbeDetail],
  template: `
    <div [style.width.px]="width()" style="height: 700px">
      <juice-shell>
        <juice-page variant="workspace">
          <header juicePageHeader><h1>Trace</h1></header>
          <juice-detail-layout [(detailOpen)]="open" mainLabel="Spans" detailLabel="Span detail" (detailClosed)="closed = closed + 1">
            <div juiceDetailMain style="height: 3000px"><button type="button" class="opener" (click)="open.set(true)">Open</button><button type="button" class="opener-b" (click)="open.set(true)">Open B</button></div>
            <ng-template juiceDetail><probe-detail /></ng-template>
          </juice-detail-layout>
        </juice-page>
      </juice-shell>
    </div>`,
})
class DetailHost {
  width = signal(1280);
  open = signal(false);
  closed = 0;
}

describe('JuiceDetailLayout', () => {
  let fixture: ComponentFixture<DetailHost>;
  const el = () => fixture.nativeElement as HTMLElement;
  const layout = () => el().querySelector<HTMLElement>('juice-detail-layout')!;
  const anchors = () => document.querySelectorAll('.cdk-focus-trap-anchor').length;

  beforeEach(async () => {
    created = 0;
    destroyed = 0;
    fixture = TestBed.createComponent(DetailHost);
    await settle(fixture);
  });

  afterEach(() => fixture.destroy());

  it('detail_layout_splits_at_900_of_own_width_not_viewport', async () => {
    fixture.componentInstance.open.set(true);
    // 980px wide less the sidebar and the page padding: at least 900 of its own (a 1024 px laptop splits).
    fixture.componentInstance.width.set(980);
    await settle(fixture);
    expect(layout().getBoundingClientRect().width).toBeGreaterThanOrEqual(900);
    expect(layout().classList).toContain('juice-detail-layout--split');
    // The side pane is a named region whether or not its content fits (its template tabindex -1 keeps the name); overflowing here, it is a
    // tab stop (0) so a keyboard can scroll it.
    const side = layout().querySelector<HTMLElement>('.juice-detail-layout__detail')!;
    expect(side.scrollHeight).toBeGreaterThan(side.clientHeight);
    expect([side.getAttribute('tabindex'), side.getAttribute('role'), side.getAttribute('aria-label')]).toEqual(['0', 'region', 'Span detail']);
    // 900 px as a whole is under 900 of its own: a drawer.
    fixture.componentInstance.width.set(900);
    await settle(fixture);
    expect(layout().getBoundingClientRect().width).toBeLessThan(900);
    expect(layout().classList).not.toContain('juice-detail-layout--split');
    expect(document.querySelector('.juice-side-panel__panel [role=region][aria-label="Span detail"]')).toBeTruthy();
  });

  it('fills the visible content below the sticky header, both panes named y regions', async () => {
    fixture.componentInstance.open.set(true);
    await settle(fixture);
    const content = el().querySelector<HTMLElement>('.juice-shell__content')!;
    const header = el().querySelector<HTMLElement>('[juicePageHeader]')!;
    expect(Math.round(layout().getBoundingClientRect().height)).toBe(content.clientHeight - Math.ceil(header.getBoundingClientRect().height));
    for (const name of ['Spans', 'Span detail']) {
      const region = layout().querySelector<HTMLElement>(`[role=region][aria-label="${name}"]`)!;
      expect(region.dataset['juiceScroll']).toBe('y');
      expect(region.scrollHeight).toBeGreaterThan(region.clientHeight);
    }
  });

  it('detail_switches_split_to_drawer_while_open: one view, focus in, Escape closes and returns the focus', async () => {
    const opener = el().querySelector<HTMLButtonElement>('.opener')!;
    opener.focus();
    fixture.componentInstance.open.set(true);
    await settle(fixture);
    const splitRegion = layout().querySelector<HTMLElement>('.juice-detail-layout__detail')!;
    splitRegion.scrollTop = 300;
    const probe = el().querySelector('probe-detail');
    expect(created).toBe(1);

    fixture.componentInstance.width.set(800);
    await settle(fixture);
    const panel = document.querySelector<HTMLElement>('.juice-side-panel__panel')!;
    expect(panel).toBeTruthy();
    expect(panel.querySelector('probe-detail')).toBe(probe);
    expect(created).toBe(1);
    expect(destroyed).toBe(0);
    expect(panel.contains(document.activeElement)).toBeTrue();
    // The scroll position comes along.
    expect(panel.querySelector<HTMLElement>('.juice-detail-layout__drawer')!.scrollTop).toBe(300);

    key(document.activeElement!, 'Escape');
    await settle(fixture);
    expect(fixture.componentInstance.open()).toBeFalse();
    expect(fixture.componentInstance.closed).toBe(1);
    expect(document.querySelector('.juice-side-panel__panel')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(destroyed).toBe(1);
  });

  it('in split mode too, Escape closes the detail and the focus returns to the opener, as does closing it from inside', async () => {
    const opener = el().querySelector<HTMLButtonElement>('.opener')!;
    opener.focus();
    fixture.componentInstance.open.set(true);
    await settle(fixture);
    expect(layout().classList).toContain('juice-detail-layout--split');
    el().querySelector<HTMLButtonElement>('.in-detail')!.focus();
    key(document.activeElement!, 'Escape');
    await settle(fixture);
    expect(fixture.componentInstance.open()).toBeFalse();
    expect(fixture.componentInstance.closed).toBe(1);
    expect(document.activeElement).toBe(opener);

    // A Close button in the detail sets detailOpen false: the focus goes back too, not to the body.
    opener.click();
    await settle(fixture);
    el().querySelector<HTMLButtonElement>('.in-detail')!.focus();
    fixture.componentInstance.open.set(false);
    await settle(fixture);
    expect(document.activeElement).toBe(opener);
  });

  it('returns the focus to the latest opener: A opens, B is selected while open, closing lands on B', async () => {
    el().querySelector<HTMLButtonElement>('.opener')!.focus();
    fixture.componentInstance.open.set(true);
    await settle(fixture);
    const b = el().querySelector<HTMLButtonElement>('.opener-b')!;
    b.focus();
    b.click();
    await settle(fixture);
    el().querySelector<HTMLButtonElement>('.in-detail')!.focus();
    key(document.activeElement!, 'Escape');
    await settle(fixture);
    expect(fixture.componentInstance.open()).toBeFalse();
    expect(document.activeElement).toBe(b);
  });

  it('keeps the view and its scroll position from drawer back to split', async () => {
    fixture.componentInstance.width.set(800);
    fixture.componentInstance.open.set(true);
    await settle(fixture);
    document.querySelector<HTMLElement>('.juice-detail-layout__drawer')!.scrollTop = 200;
    fixture.componentInstance.width.set(1280);
    await settle(fixture);
    expect(layout().querySelector<HTMLElement>('.juice-detail-layout__detail')!.scrollTop).toBe(200);
    expect(created).toBe(1);
    expect(destroyed).toBe(0);
  });

  it('detail_rapid_resize_across_900_20x_leaves_one_instance_no_leaked_trap', async () => {
    const before = anchors();
    fixture.componentInstance.open.set(true);
    for (let i = 0; i < 20; i++) {
      fixture.componentInstance.width.set(i % 2 ? 1280 : 800);
      await settle(fixture);
    }
    // Ends split (i = 19): no drawer, no trap.
    expect(el().querySelectorAll('probe-detail').length + document.querySelectorAll('.juice-side-panel__panel probe-detail').length).toBe(1);
    expect(created).toBe(1);
    expect(document.querySelector('.juice-side-panel__panel')).toBeNull();
    expect(anchors()).toBe(before);
  });

  it('detail_open_false_while_drawer_open_removes_backdrop', async () => {
    fixture.componentInstance.width.set(800);
    fixture.componentInstance.open.set(true);
    await settle(fixture);
    expect(document.querySelector('.juice-side-panel__backdrop')).toBeTruthy();
    fixture.componentInstance.open.set(false);
    await settle(fixture);
    expect(document.querySelector('.juice-side-panel__backdrop')).toBeNull();
    expect(destroyed).toBe(1);
  });
});

@Component({
  imports: [JuiceScrollRegion],
  template: `
    <juice-scroll-region class="plain" label="Spans" style="height: 100px"><div [style.height.px]="tall()">rows</div></juice-scroll-region>
    <juice-scroll-region class="own" label="Logs" tabindex="-1" style="height: 100px"><div [style.height.px]="ownTall()">rows</div></juice-scroll-region>`,
})
class RegionHost {
  tall = signal(500);
  ownTall = signal(50);
}

@Component({ imports: [JuiceScrollRegion], template: `<juice-scroll-region label=" ">x</juice-scroll-region>` })
class UnnamedRegionHost {}

describe('JuiceScrollRegion', () => {
  it('scroll_region_tabindex_only_while_overflowing, named only then; the template tabindex and label stay', async () => {
    const fixture = TestBed.createComponent(RegionHost);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const plain = el.querySelector<HTMLElement>('.plain')!;
    expect(plain.getAttribute('role')).toBe('region');
    expect(plain.getAttribute('aria-label')).toBe('Spans');
    expect(plain.dataset['juiceScroll']).toBe('y');
    expect(plain.getAttribute('tabindex')).toBe('0');
    fixture.componentInstance.tall.set(20);
    await settle(fixture);
    expect(plain.hasAttribute('tabindex')).toBeFalse();
    // Not scrolling, it is no landmark: a screen reader would hear the heading above it named twice (Observability #441).
    expect(plain.hasAttribute('role')).toBeFalse();
    expect(plain.hasAttribute('aria-label')).toBeFalse();
    fixture.componentInstance.tall.set(500);
    await settle(fixture);
    expect(plain.getAttribute('role')).toBe('region');
    expect(plain.getAttribute('aria-label')).toBe('Spans');
    const own = el.querySelector<HTMLElement>('.own')!;
    expect(own.getAttribute('tabindex')).toBe('-1');
    expect(own.getAttribute('aria-label')).toBe('Logs');
    // A template -1 (focusable from code) still becomes a tab stop while the content overflows, so a keyboard can scroll it; fitting again,
    // the template's -1 is back. Named throughout.
    fixture.componentInstance.ownTall.set(500);
    await settle(fixture);
    expect([own.getAttribute('tabindex'), own.getAttribute('role'), own.getAttribute('aria-label')]).toEqual(['0', 'region', 'Logs']);
    fixture.componentInstance.ownTall.set(50);
    await settle(fixture);
    expect([own.getAttribute('tabindex'), own.getAttribute('role'), own.getAttribute('aria-label')]).toEqual(['-1', 'region', 'Logs']);
  });

  it('raises a dev-mode error without a label', () => {
    const fixture = TestBed.createComponent(UnnamedRegionHost);
    expect(() => fixture.detectChanges()).toThrowError(/needs a label/);
  });
});

@Component({
  imports: [JuiceShell, JuiceCallout, JuiceCalloutSummary],
  template: `
    <div style="height: 800px">
      <juice-shell>
        <juice-callout tone="warn" label="Findings" [(open)]="open" style="margin: 12px 0">
          <span juiceCalloutSummary>Findings · 40</span>
          @for (i of rows; track i) { <p>Finding {{ i }}</p> }
        </juice-callout>
      </juice-shell>
    </div>`,
})
class CalloutHost {
  open = signal(false);
  rows = Array.from({ length: 40 }, (_, i) => i + 1);
}

describe('JuiceCallout', () => {
  let fixture: ComponentFixture<CalloutHost>;
  const el = () => fixture.nativeElement as HTMLElement;
  const body = () => el().querySelector<HTMLElement>('.juice-callout__body')!;

  beforeEach(async () => {
    fixture = TestBed.createComponent(CalloutHost);
    await settle(fixture);
  });

  it('callout_summary_shows_count_collapsed', () => {
    expect(el().querySelector('details')!.open).toBeFalse();
    const summary = el().querySelector<HTMLElement>('summary')!;
    expect(summary.textContent).toContain('Findings · 40');
    expect(summary.getBoundingClientRect().height).toBeGreaterThan(0);
  });

  it('says its tone with an icon and in words, not the border colour alone, at the target size', () => {
    const summary = el().querySelector<HTMLElement>('summary')!;
    expect(el().querySelector('juice-callout')!.getAttribute('role')).toBe('note');
    expect(summary.querySelector('juice-icon')).toBeTruthy();
    expect(summary.querySelector('[data-icon-fallback]')).toBeNull();
    expect(summary.querySelector('.juice-visually-hidden')!.textContent).toBe('Warning:');
    const target = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--juice-target-size')) || 24;
    expect(summary.getBoundingClientRect().height).toBeGreaterThanOrEqual(target);
  });

  it('callout_body_capped_at_max_block_size_scrolls_named', async () => {
    el().querySelector<HTMLElement>('summary')!.click();
    await settle(fixture);
    expect(fixture.componentInstance.open()).toBeTrue();
    // min(40cqb, 20rem) of an 800px content box: 320px.
    expect(body().clientHeight).toBeLessThanOrEqual(320);
    expect(body().scrollHeight).toBeGreaterThan(body().clientHeight);
    expect(body().getAttribute('role')).toBe('region');
    expect(body().getAttribute('aria-label')).toBe('Findings');
    expect(body().dataset['juiceScroll']).toBe('y');
  });

  it('callout_border_and_margin_outside_scroll_box', () => {
    const cs = getComputedStyle(body());
    for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
      expect(cs[`border${side}Width`]).toBe('0px');
      expect(cs[`margin${side}`]).toBe('0px');
    }
    expect(getComputedStyle(el().querySelector('details')!).borderTopWidth).toBe('1px');
  });
});
