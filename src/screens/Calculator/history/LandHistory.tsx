import type { HistoryEntry } from '../../../features/calculationHistory';
import {
  landConversionService,
  type LandConversionGroups,
  type LandConverter,
} from '../../../features/land';
import { useTranslation } from '../../../i18n';
import {
  buildInputLine,
  buildLandDisplay,
  buildMixedInputLine,
} from '../LandCalculator/landDisplay';
import type { LandFamilyConfig } from '../LandCalculator/landFamilyConfig';
import { LandResultCard } from '../LandCalculator/LandResultCard';
import { CalculationHistory } from './CalculationHistory';
import { LAND_HISTORY_TYPE, parseLandPayload } from './landHistoryUtils';

interface LandHistoryProps {
  config: LandFamilyConfig;
  service?: LandConverter;
}

/** History for one land calculator (Terai or Hill), on its own screen only. */
export function LandHistory({
  config,
  service = landConversionService,
}: LandHistoryProps) {
  const { t, formatDigits } = useTranslation();

  const inputLine = (entry: HistoryEntry) => {
    const payload = parseLandPayload(entry.payload, config);
    if (!payload) {
      return null;
    }
    return payload.kind === 'single'
      ? buildInputLine(payload.value, payload.unit, t, formatDigits)
      : buildMixedInputLine(config.units, payload.fields, t, formatDigits);
  };

  return (
    <CalculationHistory
      calculatorType={LAND_HISTORY_TYPE[config.family]}
      summarize={inputLine}
      renderResult={entry => {
        const line = inputLine(entry);
        const groups = entry.result as LandConversionGroups | null;
        if (line === null || !groups || typeof groups !== 'object') {
          return null;
        }
        return (
          <LandResultCard
            title={t(config.resultTitleKey)}
            fileNamePrefix={config.fileNamePrefix}
            groups={buildLandDisplay(groups, service, t, formatDigits)}
            inputLine={line}
          />
        );
      }}
    />
  );
}
