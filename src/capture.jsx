import { createRoot } from 'react-dom/client';
import World from './world/World';

// Dev only (see capture.html): the hero's orbit scene, alone, for re-shooting its stills.
createRoot(document.getElementById('root')).render(<World />);
