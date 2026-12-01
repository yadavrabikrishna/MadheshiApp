import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Provider } from 'react-redux';

import type { PreferencesRepository } from '../../../storage';
import { createAppStore } from '../../../store';
import { HomeSection } from '../HomeSection';

function renderWithStore(ui: React.ReactElement) {
  const store = createAppStore({
    preferencesRepository: {} as unknown as PreferencesRepository,
    getSystemTheme: () => 'light',
  });
  return render(<Provider store={store}>{ui}</Provider>);
}

describe('HomeSection', () => {
  it('an empty slot renders no heading and no content', async () => {
    await renderWithStore(<HomeSection id="quickTools" title="Quick Tools" />);
    expect(screen.getByTestId('home-section-quickTools')).toBeOnTheScreen();
    expect(screen.queryByText('Quick Tools')).toBeNull();
    expect(screen.queryByRole('header')).toBeNull();
  });

  it('a slot with a module shows its heading (as a header) above it', async () => {
    await renderWithStore(
      <HomeSection id="latestNews" title="Latest News">
        <Text>module content</Text>
      </HomeSection>,
    );
    expect(
      screen.getByRole('header', { name: 'Latest News' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('module content')).toBeOnTheScreen();
  });
});
