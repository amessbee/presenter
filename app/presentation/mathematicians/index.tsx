import { SlideNumber } from "../core/SlideFooter";
import { useFloatingPosition } from "../core/useFloatingPosition";
import type { ReactNode } from "react";
import type { SlideMeta, SlideRendererProps } from "../core/types";
import MathematicianSlide, {
  type MathematicianContent,
} from "../layouts/MathematicianSlide";
import catalogData from "./catalog.mjs";
import MaryamLoops, { type MaryamLoopsContent } from "./MaryamLoops";
import "./spotlight.css";

export const mathematicianSupplementGroup = "mathematician-spotlight";

type SpotlightSlideContent = MathematicianContent & {
  timing: string;
  note: string;
  animation?: MaryamLoopsContent;
};

export type MathematicianSpotlight = {
  id: string;
  name: string;
  lifespan: string;
  region: string;
  woman?: boolean;
  living?: boolean;
  summary: string;
  motif: string;
  artwork: {
    image?: string;
    portrait?: string;
    scene?: string;
    portraitAlt: string;
    sceneAlt: string;
  };
  slides: SpotlightSlideContent[];
  sources: string[];
};

const catalog = catalogData.spotlights as MathematicianSpotlight[];

export const mathematicianCatalog = catalog.map(
  ({ id, name, lifespan, region, summary, woman, living }) => ({
    id,
    name,
    lifespan,
    region,
    summary,
    woman,
    living,
  }),
);

export function hasMathematician(id: string) {
  return catalog.some((person) => person.id === id);
}

function resolveArtwork(
  person: MathematicianSpotlight,
  slideIndex: number,
): Pick<MathematicianContent, "image" | "imageAlt" | "imageCrop" | "imageCredit"> {
  if (slideIndex > 1) {
    const idea = slideIndex === 2;
    return {
      image: `/mathematicians/${person.id}/concept-legacy.png`,
      imageAlt: idea
        ? `${person.name}'s mathematical idea in abstract digital artwork`
        : `${person.name}'s mathematical legacy in abstract digital artwork`,
      imageCrop: idea ? "left" : "right",
      imageCredit: "Original AI-illustrated abstract digital artwork",
    };
  }
  const portrait = slideIndex === 0;
  if (person.artwork.image) {
    return {
      image: person.artwork.image,
      imageAlt: portrait ? person.artwork.portraitAlt : person.artwork.sceneAlt,
      imageCrop: portrait ? "left" : "right",
      imageCredit: "Original AI-illustrated abstract digital artwork",
    };
  }
  return {
    image: portrait ? person.artwork.portrait : person.artwork.scene,
    imageAlt: portrait ? person.artwork.portraitAlt : person.artwork.sceneAlt,
    imageCredit: "Original AI-illustrated abstract digital artwork",
  };
}

export type SpotlightSlide = SlideMeta &
  MathematicianContent & {
    mathematicianId: string;
  };

export function createMathematicianSpotlight(id: string) {
  const person = catalog.find((entry) => entry.id === id) ?? catalog[0];
  const source = person.sources.join("; ");
  const slides: SpotlightSlide[] = person.slides.map((slide, slideIndex) => ({
    ...slide,
    ...resolveArtwork(person, slideIndex),
    title: slide.title,
    animations: slide.animation ? [slide.animation] : [],
    source,
    layout: "mathematician",
    revealMode: slideIndex === 1 ? "solution" : undefined,
    supplementGroup: mathematicianSupplementGroup,
    mathematicianId: person.id,
    motif: person.motif,
  }));

  function renderSlide({ index, number = index + 1 }: SlideRendererProps) {
    return (
      <MathematicianSlide
        slide={slides[index]}
        visual={
          person.slides[index].animation?.kind === "surface-loops" ? (
            <MaryamLoops content={person.slides[index].animation} />
          ) : undefined
        }
        footer={
          <footer className="slide-footer" data-reveal-content>
            <span>MATHEMATICIAN SPOTLIGHT</span>
            <span className="footer-name">{person.name}</span>
            <span>
              <SlideNumber number={number} />
            </span>
          </footer>
        }
      />
    );
  }

  return { person, slides, renderSlide };
}

export function MathematicianPicker({
  positionKey,
  selectedId,
  included,
  onSelect,
  onIncludedChange,
}: {
  positionKey: string;
  selectedId: string;
  included: boolean;
  onSelect: (id: string) => void;
  onIncludedChange: (included: boolean) => void;
}) {
  const { panelRef, style, dragging, handleProps } = useFloatingPosition(positionKey);
  return (
    <aside
      ref={panelRef}
      className="spotlight-picker"
      aria-label="Mathematician spotlight"
      style={style}
      data-dragging={dragging}
    >
      <div className="spotlight-picker-heading">
        <button
          type="button"
          className="spotlight-drag-handle"
          aria-label="Move mathematician selector"
          title="Drag to move. Arrow keys move; Home or double-click resets."
          {...handleProps}
        >
          <span aria-hidden="true">⠿</span> MATHEMATICIAN SPOTLIGHT
        </button>
        <label className="spotlight-switch">
          <input
            type="checkbox"
            checked={included}
            onChange={(event) => onIncludedChange(event.target.checked)}
          />
          <span>{included ? "Included" : "Omitted"}</span>
        </label>
      </div>
      <label className="spotlight-select-label">
        <span className="sr-only">Choose a mathematician</span>
        <select
          value={selectedId}
          onChange={(event) => onSelect(event.target.value)}
          disabled={!included}
        >
          {mathematicianCatalog.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name} · {person.lifespan}
            </option>
          ))}
        </select>
      </label>
    </aside>
  );
}

export function renderSpotlightSlide(id: string, props: SlideRendererProps): ReactNode {
  return createMathematicianSpotlight(id).renderSlide(props);
}
