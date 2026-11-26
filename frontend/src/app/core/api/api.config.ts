import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export const API_BASE_URL = environment.apiUrl;

/** Empty when no API is hosted: the site then runs on its bundled content. */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => API_BASE_URL,
});
