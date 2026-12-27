import type { HistoryEntry } from '../../../features/calculationHistory';
import { useTranslation } from '../../../i18n';
import { fillTemplate, groupDecimalString } from '../../../utils';
import type { InterestCalculatorConfig } from '../InterestCalculator/interestCalculatorConfig';
import { SimpleInterestResultCard } from '../InterestCalculator/SimpleInterestResultCard';
import { formatDuration } from '../InterestCalculator/simpleInterestDisplay';
import { CalculationHistory } from './CalculationHistory';
import {
  INTEREST_HISTORY_TYPE,
  parseInterestPayload,
  reviveInterestResult,
} from './interestHistoryUtils';

/**
 * History for one interest calculator (Simple or Compound), on its own screen
 * only. An entry shows exactly what was saved (its inputs and its saved
 * result); nothing is recalculated, so later changes to the calculation logic
 * never rewrite old entries.
 */
export function InterestHistory({
  config,
}: {
  config: InterestCalculatorConfig;
}) {
  const { t, formatDigits } = useTranslation();

  const read = (entry: HistoryEntry) => {
    const payload = parseInterestPayload(entry.payload);
    const result = reviveInterestResult(entry.result);
    return payload && result ? { payload, result } : null;
  };

  const summarize = (entry: HistoryEntry) => {
    const parsed = read(entry);
    if (!parsed) {
      return null;
    }
    const { payload, result } = parsed;
    const when =
      payload.durationMode === 'dateRange'
        ? `${payload.startDate} – ${payload.endDate}`
        : formatDuration(result.duration, t);
    return formatDigits(
      fillTemplate('{principal} · {rate}% · {when}', {
        principal: groupDecimalString(payload.principal),
        rate: payload.rate,
        when,
      }),
    );
  };

  return (
    <CalculationHistory
      calculatorType={INTEREST_HISTORY_TYPE[config.type]}
      summarize={summarize}
      renderResult={entry => {
        const parsed = read(entry);
        return parsed ? (
          <SimpleInterestResultCard
            result={parsed.result}
            type={config.type}
            enteredRate={parsed.payload.rate}
            rateConfig={parsed.payload.rateConfig}
            showDates={parsed.payload.durationMode === 'dateRange'}
          />
        ) : null;
      }}
    />
  );
}
