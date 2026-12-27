import {
  Activity,
  useCallback,
  useState,
  useSyncExternalStore,
  type ReactElement,
} from "react";
import { createPortal } from "react-dom";

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

// Keep the React subtree and form controls alive, while taking the inactive DOM
// out of the stage. Editors, transitions and accessibility see one slide only.
// Activity suspends effects (including timers and keyboard listeners) offstage.
function SlideHost({ children }: { children: ReactElement }) {
  const [host] = useState(() => {
    const node = document.createElement("div");
    node.style.display = "contents";
    return node;
  });
  const [saved] = useState(() => ({
    scroll: new Map<Element, [number, number]>(),
    playing: new Set<HTMLMediaElement>(),
    motion: new Map<Element, Map<string, number>>(),
  }));
  const mount = useCallback(
    (slot: HTMLDivElement | null) => {
      if (!slot) return;
      slot.appendChild(host);
      for (const [node, [left, top]] of saved.scroll) {
        node.scrollLeft = left;
        node.scrollTop = top;
      }
      saved.scroll.clear();
      for (const media of saved.playing) void media.play().catch(() => {});
      saved.playing.clear();
      if (saved.motion.size) {
        for (const animation of host.getAnimations({ subtree: true })) {
          const target = (animation.effect as KeyframeEffect | null)?.target;
          if (!target || !(animation instanceof CSSAnimation)) continue;
          const time = saved.motion.get(target)?.get(animation.animationName);
          if (time !== undefined) animation.currentTime = time;
        }
        saved.motion.clear();
      }
      return () => {
        for (const node of host.querySelectorAll("*")) {
          if (node.scrollTop || node.scrollLeft)
            saved.scroll.set(node, [node.scrollLeft, node.scrollTop]);
          if (node instanceof HTMLMediaElement && !node.paused && !node.ended) {
            saved.playing.add(node);
            node.pause();
          }
        }
        for (const animation of host.getAnimations({ subtree: true })) {
          const target = (animation.effect as KeyframeEffect | null)?.target;
          if (
            !target ||
            !(animation instanceof CSSAnimation) ||
            typeof animation.currentTime !== "number"
          )
            continue;
          const times = saved.motion.get(target) ?? new Map<string, number>();
          times.set(animation.animationName, animation.currentTime);
          saved.motion.set(target, times);
        }
        host.remove();
      };
    },
    [host, saved],
  );
  return (
    <>
      <div ref={mount} style={{ display: "contents" }} />
      {createPortal(children, host)}
    </>
  );
}

/** Cache only visited slides. Notes, action items and print pages stay transient. */
export function RetainedSlides({
  enabled,
  index,
  children,
}: {
  enabled: boolean;
  index: number | null;
  children: ReactElement;
}) {
  const hydrated = useSyncExternalStore(subscribe, client, server);
  const [visited, setVisited] = useState(() => new Map<number, ReactElement>());
  if (!enabled || !hydrated) return children;
  if (index !== null && visited.get(index) !== children) {
    // React retries this component before committing, keeping the exact element
    // for the previous page without re-rendering all visited slides on each tick.
    setVisited(new Map(visited).set(index, children));
  }
  return (
    <>
      {Array.from(visited, ([id, slide]) => (
        <Activity key={id} mode={id === index ? "visible" : "hidden"}>
          <SlideHost>{slide}</SlideHost>
        </Activity>
      ))}
      {index === null && children}
    </>
  );
}
