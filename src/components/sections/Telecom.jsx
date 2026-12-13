import { lazy } from 'react';
import SceneSection from '../SceneSection';
import TopicSummary from '../TopicSummary';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { telecom } from '../../data/content';

const SatelliteDish = lazy(() => import('../three/SatelliteDish'));

export default function Telecom() {
  const isDesktop = useIsDesktop('(min-width: 1024px)');
  return (
    <SceneSection id="telecom" labelledBy="telecom-title" scene={<SatelliteDish shiftX={isDesktop ? 3.6 : 0} />}>
      <TopicSummary id="telecom" lines={['Signals and', 'telecom']} topic={telecom} tone="plain" projects={telecom.projects} />
    </SceneSection>
  );
}
