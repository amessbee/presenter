import type { ReactNode } from "react";
import "./mathematician-slide.css";

export type MathematicianContent = {
  title: string;
  kicker?: string;
  body?: string;
  image?: string;
  imageAlt?: string;
  imageCredit?: string;
  visualMode?: "portrait" | "document" | "scene" | "idea" | "legacy";
  imageCrop?: "left" | "right";
  motif?: string;
  milestones?: { label: string; detail: string }[];
  formula?: string;
  caption?: string;
};

export default function MathematicianSlide({
  slide,
  footer,
  visual,
}: {
  slide: MathematicianContent;
  footer: ReactNode;
  visual?: ReactNode;
}) {
  return (
    <article
      className={`slide mathematician-slide math-person-${slide.visualMode}${visual ? " math-person-animated" : ""}`}
    >
      {visual}
      {!visual && slide.image && (
        <figure className={`math-person-image crop-${slide.imageCrop ?? "full"}`}>
          {slide.imageCrop ? (
            <div
              className="math-person-image-crop"
              role="img"
              aria-label={slide.imageAlt ?? ""}
              style={{ backgroundImage: `url("${slide.image}")` }}
            />
          ) : (
            <>
              {/* Local archival images retain their native aspect ratios in print. */}
              <img src={slide.image} alt={slide.imageAlt ?? ""} />
            </>
          )}
          {slide.imageCredit && <figcaption>{slide.imageCredit}</figcaption>}
        </figure>
      )}
      {!visual && !slide.image && (
        <div className="math-person-motif" aria-hidden="true">
          <span>{slide.motif ?? "∞"}</span>
        </div>
      )}
      <div className="math-person-copy">
        <p className="kicker">{slide.kicker}</p>
        <h1>{slide.title}</h1>
        {slide.body && <p className="math-person-intro">{slide.body}</p>}
        <div className="math-person-discovery" data-reveal-solution>
          {slide.milestones && (
            <dl className="math-person-milestones">
              {slide.milestones.map((milestone, index) => (
                <div key={`${milestone.label}-${index}`}>
                  <dt>{milestone.label}</dt>
                  <dd>{milestone.detail}</dd>
                </div>
              ))}
            </dl>
          )}
          {slide.formula && <p className="math-person-formula">{slide.formula}</p>}
          {slide.caption && <p className="math-person-caption">{slide.caption}</p>}
        </div>
      </div>
      {footer}
    </article>
  );
}
