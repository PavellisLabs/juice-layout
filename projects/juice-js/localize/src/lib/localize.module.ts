import { NgModule, ModuleWithProviders } from '@angular/core';
import { CommonModule } from '@angular/common';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { CultureComponent } from './culture.component';
import { LocalizeConfig, ILocalizeConfig } from './localize.config';
import { LocalizeService } from './localize.service';
import { JuiceOption, JuiceSelect } from '@juice-js/ui';
import { FormsModule } from '@angular/forms';

@NgModule({ declarations: [
        CultureComponent,
    ],
    exports: [
        CultureComponent
    ], imports: [JuiceSelect,
        JuiceOption,
        CommonModule,
        FormsModule], providers: [provideHttpClient(withXhr(), withInterceptorsFromDi())] })
export class LocalizeModule {
  public static forRoot(config: ILocalizeConfig): ModuleWithProviders<LocalizeModule> {

    return {
        ngModule: LocalizeModule,
        providers: [
            LocalizeService,
            {
                provide: LocalizeConfig,
                useValue: config
            }
        ]
    };
  }
 }
