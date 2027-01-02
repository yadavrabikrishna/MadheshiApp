import { screen, userEvent } from '@testing-library/react-native';

import type { ToolId } from '../features/tools';
import type { CalculatorId } from '../types/calculators';

const TOOL_OF: Record<CalculatorId, ToolId> = {
  simpleInterest: 'simpleInterest',
  compoundInterest: 'compoundInterest',
  ageAd: 'ageCalculator',
  ageBs: 'ageCalculator',
  terai: 'landUnitConverter',
  hillMountain: 'landUnitConverter',
  basic: 'simpleCalculator',
};

/**
 * Opens the Tools tab and, from the catalogue, the tool of `active` (which must
 * be the calculator that is currently selected, so the choice is kept). If the
 * tab already shows the calculators, pressing it is enough.
 */
export async function openCalculators(
  user: ReturnType<typeof userEvent.setup>,
  active: CalculatorId = 'simpleInterest',
) {
  await user.press(screen.getByRole('button', { name: /^(Tools|टुल), tab/ }));
  const tool = screen.queryByTestId(`tool-${TOOL_OF[active]}`);
  if (tool) {
    await user.press(tool);
  }
}
