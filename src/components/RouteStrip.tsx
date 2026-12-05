import { currentNode, ROUTES } from '../game/content';
import type { GameState } from '../game/types';

export default function RouteStrip({ state }: { state: GameState }) {
  const route = state.route ? ROUTES[state.route] : null;
  const nodes = route?.nodes ?? ['Tortuga', '?', '?', '?', '?', 'La Fosse'];
  const current = currentNode(state);

  return (
    <nav className="route-strip" aria-label="Route du voyage">
      <ol className="route-list">
        {nodes.map((node, index) => {
          const active = index === current;
          const passed = index < current;
          const unknown = !route && index > 0 && index < 5;
          return (
            <li
              key={`${node}-${index}`}
              className={`route-node ${active ? 'is-active' : ''} ${passed ? 'is-passed' : ''} ${unknown ? 'is-unknown' : ''}`}
              aria-current={active ? 'step' : undefined}
              aria-label={unknown ? 'Route à choisir' : `${node}${active ? ', position actuelle' : ''}`}
            >
              <span className="route-dot" aria-hidden="true" />
              <span className="route-label">{unknown ? '?' : node}</span>
              {active && (
                <span className="route-ship" aria-hidden="true">
                  <img src="./images/sea-calm.webp" alt="" />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
