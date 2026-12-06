import {
  ApplicationConfig,
  InjectionToken,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';

export const PRODUCTION_GAME_URL = new InjectionToken<`https://${string}`>(
  'Production game URL',
  {
    factory: () => 'https://minutepuff.com/',
  },
);
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners()],
};
