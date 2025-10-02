import type { ReactElement } from 'react';

export function Logo(): ReactElement {
  return (
    <h1 className="text-6xl md:text-8xl font-extralight text-center text-foreground font-headline">
      Dashboard<span className="font-medium text-primary">Lite</span>
    </h1>
  );
}
