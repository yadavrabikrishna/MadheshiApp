import { TurboModuleRegistry, type TurboModule } from 'react-native';

export interface Spec extends TurboModule {
  /** Opens an http(s) address in a browser app; false when there is none. */
  open(url: string): Promise<boolean>;
}

// `get`, not `getEnforcing`: there is no implementation on iOS or in Jest.
export default TurboModuleRegistry.get<Spec>('ExternalBrowser');
