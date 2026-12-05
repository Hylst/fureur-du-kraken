import type { ReactNode } from 'react';

interface StageProps {
  scene: string;
  alt: string;
  weather?: 'storm' | 'fog' | 'none';
  children?: ReactNode;
  priority?: boolean;
}

export default function Stage({ scene, alt, weather = 'none', children, priority = false }: StageProps) {
  return (
    <figure className={`scene-frame ${weather !== 'none' ? `scene-${weather}` : ''}`}>
      <img
        key={scene}
        className="scene-art"
        src={scene}
        alt={alt}
        width={1024}
        height={576}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
      />
      <div className="scene-vignette" aria-hidden="true" />
      <div className="scene-grain" aria-hidden="true" />
      {weather === 'storm' && <div className="scene-rain" aria-hidden="true" />}
      {weather === 'storm' && <div className="scene-flash" aria-hidden="true" />}
      {weather === 'fog' && <div className="scene-fog" aria-hidden="true" />}
      {children}
    </figure>
  );
}
