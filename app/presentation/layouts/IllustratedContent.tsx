import type { CSSProperties, ReactNode } from "react";
import "./illustrated-content.css";

export type StoryIllustration = {
  src: string;
  alt: string;
  layout: "beside" | "panorama" | "inset";
  side?: "left" | "right";
  position?: string;
  fit?: "cover" | "contain";
};

/** Pairs editable teaching content with independently composed story artwork. */
export default function IllustratedContent({
  illustration,
  lead,
  children,
}: {
  illustration: StoryIllustration;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={`illustrated-content illustrated-${illustration.layout}`}
      data-art-side={illustration.side ?? "right"}
      data-zoom-layout={illustration.layout}
    >
      {lead && <div className="illustrated-lead">{lead}</div>}
      <div className="illustrated-main">{children}</div>
      <figure
        className="illustrated-scene"
        data-art-fit={illustration.fit ?? "cover"}
        data-zoom-decoration="true"
      >
        <img
          src={illustration.src}
          alt={illustration.alt}
          style={{ objectPosition: illustration.position } as CSSProperties}
        />
      </figure>
    </div>
  );
}
