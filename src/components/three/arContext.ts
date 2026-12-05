import { createContext } from 'react';

/** drei <Html> distanceFactor for node labels (preview: 6; AR: scaled to the AR viewing distance). */
export const LabelFactorContext = createContext<number>(6);
