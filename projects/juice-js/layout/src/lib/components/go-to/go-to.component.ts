import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { JuiceIcon } from '@juice-js/icons';
import { GoToService, JuiceGoToOutcome } from '../../services/go-to.service';

/** The top bar's "go to" field: the app's {@link JUICE_GO_TO} lookup, run on Enter. What it found nothing for is said under it. */
@Component({
  selector: 'juice-go-to',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, JuiceIcon],
  template: `
    @if (service.provider; as p) {
      <form class="go-to" role="search" [attr.aria-label]="p.placeholder" (submit)="$event.preventDefault(); run()">
        <juice-icon class="icon" name="search" [size]="16" />
        <input type="text" data-testid="go-to" autocomplete="off" spellcheck="false" [placeholder]="p.placeholder" [attr.aria-label]="p.placeholder"
          aria-describedby="juice-go-to-message" [value]="query()" (input)="query.set($any($event.target).value); outcome.set(null)">
        <p class="message" id="juice-go-to-message" role="status">
          @switch (outcome()) {
            @case ('none') { {{ 'Nothing found for' | translate }} “{{ asked() }}” }
            @case ('failed') { {{ 'The lookup failed' | translate }} }
          }
        </p>
      </form>
    }`,
  styleUrls: ['./go-to.component.scss'],
})
export class GoToComponent {
  readonly service = inject(GoToService);
  readonly query = signal('');
  readonly asked = signal('');
  readonly outcome = signal<JuiceGoToOutcome | null>(null);

  async run() {
    if (!this.query().trim()) return;
    this.asked.set(this.query().trim());
    const outcome = await this.service.go(this.query());
    this.outcome.set(outcome);
    if (outcome === 'opened') this.query.set('');
  }
}
