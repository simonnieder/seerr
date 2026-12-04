import { sliderTitles } from '@app/components/Discover/constants';
import MediaSlider from '@app/components/MediaSlider';
import { useUser } from '@app/hooks/useUser';
import { useIntl } from 'react-intl';

// Built-in slider for the signed-in user's public Letterboxd watchlist.
// Renders nothing until they set a username in their general settings.
const LetterboxdWatchlistSlider = () => {
  const intl = useIntl();
  const { user } = useUser();
  const username = user?.settings?.letterboxdUsername;

  if (!username) {
    return null;
  }

  const list = encodeURIComponent(username);

  return (
    <MediaSlider
      sliderKey={`letterboxd-watchlist-${username}`}
      title={intl.formatMessage(sliderTitles.letterboxdwatchlist)}
      url="/api/v1/discover/letterboxd"
      extraParams={`list=${list}`}
      linkUrl={`/discover/letterboxd?list=${list}`}
      hideWhenEmpty
    />
  );
};

export default LetterboxdWatchlistSlider;
