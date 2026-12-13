import { lazy } from 'react';
import SceneSection from '../SceneSection';
import TopicSummary from '../TopicSummary';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { dataScience } from '../../data/content';

const NeuralConstellation = lazy(() => import('../three/NeuralConstellation'));

export default function DataScience() {
  const isDesktop = useIsDesktop('(min-width: 1024px)');
  return (
    <SceneSection id="data" side="right" glow="green" labelledBy="data-title" scene={<NeuralConstellation shiftX={isDesktop ? -3.8 : 0} />}>
      <TopicSummary id="data" lines={['Data science', 'and AI']} topic={dataScience} tone="green" projects={dataScience.projects.slice(0, 3)} />
    </SceneSection>
  );
}
