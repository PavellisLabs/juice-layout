import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
    selector: 'juice-page-notfound',
    templateUrl: './page-notfound.component.html',
    styleUrls: ['./page-notfound.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe],
})
export class PageNotfoundComponent {

}
