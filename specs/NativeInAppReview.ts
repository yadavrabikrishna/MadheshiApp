import { TurboModuleRegistry, type TurboModule } from 'react-native';

export interface Spec extends TurboModule {
  /**
   * Requests and launches Google Play's official In-App Review flow.
   * Resolves `true` when the API flow completed without error (Google Play
   * controls whether the dialog actually displayed), or `false` when the API
   * is unavailable, has no active Activity, or fails to launch.
   */
  requestReview(): Promise<boolean>;
}

// `get`, not `getEnforcing`: there is no implementation on iOS or in Jest.
export default TurboModuleRegistry.get<Spec>('InAppReview');
