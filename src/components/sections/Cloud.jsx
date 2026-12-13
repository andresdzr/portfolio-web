import { lazy } from 'react';
import SceneSection from '../SceneSection';
import TopicSummary from '../TopicSummary';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { cloud } from '../../data/content';

const CloudNetwork = lazy(() => import('../three/CloudNetwork'));

export default function Cloud() {
  const isDesktop = useIsDesktop('(min-width: 1024px)');
  return (
    <SceneSection id="cloud" glow="silver" labelledBy="cloud-title" scene={<CloudNetwork shiftX={isDesktop ? 2.2 : 0} />}>
      <TopicSummary id="cloud" lines={['Cloud and', 'DevOps']} topic={cloud} tone="violet" projects={cloud.projects} />
    </SceneSection>
  );
}
