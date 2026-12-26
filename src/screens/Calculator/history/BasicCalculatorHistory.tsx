import type { HistoryEntry } from '../../../features/calculationHistory';
import {
  expressionText,
  type CalculatorInputState,
} from '../../../features/simpleCalculator';
import { useTranslation } from '../../../i18n';
import { CalculationHistory } from './CalculationHistory';
import { parseBasicPayload } from './basicCalculatorHistoryUtils';

const displayNumber = (value: string) => value.replace('-', '−');

/**
 * The Basic Calculator's own history, shown at the top of its screen. Tapping
 * an entry hands its saved expression and result back through `onRestore`.
 */
export function BasicCalculatorHistory({
  onRestore,
}: {
  onRestore: (state: CalculatorInputState) => void;
}) {
  const { formatDigits } = useTranslation();

  const summarize = (entry: HistoryEntry) => {
    const payload = parseBasicPayload(entry.payload);
    return payload
      ? formatDigits(
          `${expressionText(payload.tokens)} = ${displayNumber(
            payload.result,
          )}`,
        )
      : null;
  };

  return (
    <CalculationHistory
      calculatorType="basicCalculator"
      summarize={summarize}
      scrollable
      compact
      onSelect={entry => {
        const payload = parseBasicPayload(entry.payload);
        if (payload) {
          onRestore({ tokens: payload.tokens, result: payload.result });
        }
      }}
    />
  );
}
