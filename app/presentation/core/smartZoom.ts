// Work from measured styles so custom lecture layouts and container-unit fonts
// participate without maintaining a second set of slide templates.
const fixedText = ".slide-footer, .slide-joke, .kicker, [data-zoom-fixed]";
const mediaSelector = "img, svg, video, canvas";
const spacingProperties = [
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "row-gap",
  "column-gap",
] as const;

// Pending content already occupies its final space. Fit it from the first
// step, including descendants that inherit visibility from a pending parent.
function visibleForFit(node: HTMLElement, style = getComputedStyle(node)) {
  return (
    (style.visibility === "visible" || !!node.closest("[data-reveal-pending]")) &&
    (Number(style.opacity) !== 0 || node.hasAttribute("data-reveal-pending"))
  );
}

export function fitSlideText(slide: HTMLElement, requested: number) {
  const originals = new Map<Element, Map<string, [string, string]>>();
  function set(node: HTMLElement | SVGElement, name: string, value: string) {
    let properties = originals.get(node);
    if (!properties) originals.set(node, (properties = new Map()));
    if (!properties.has(name)) {
      properties.set(name, [
        node.style.getPropertyValue(name),
        node.style.getPropertyPriority(name),
      ]);
    }
    node.style.setProperty(name, value, "important");
  }
  function restore() {
    for (const [node, properties] of originals) {
      for (const [name, [value, priority]] of properties) {
        (node as HTMLElement).style.setProperty(name, value, priority);
      }
    }
  }
  if (requested === 100) return { percent: 100, restore };

  slide.classList.add("measuring-text-zoom");
  const elements = [slide, ...slide.querySelectorAll<HTMLElement>("*")].filter(
    (node) => node instanceof HTMLElement && !node.closest("svg"),
  );
  const measurements = elements.map((node) => {
    const style = getComputedStyle(node);
    const bounds = node.getBoundingClientRect();
    const children = [...node.children].filter(
      (child) => getComputedStyle(child).position !== "absolute",
    );
    const mediaColumn = children.findIndex(
      (child) =>
        !child.textContent?.trim() &&
        (child.matches(mediaSelector) || child.querySelector(mediaSelector)),
    );
    const columns = style.gridTemplateColumns.split(" ").map(Number.parseFloat);
    const rows = style.gridTemplateRows.split(" ").map(Number.parseFloat);
    const artwork =
      node.matches("[data-zoom-decoration]") &&
      Boolean(node.querySelector(mediaSelector));
    const insideArtwork = Boolean(
      node.parentElement?.closest("[data-zoom-decoration]"),
    );
    return {
      node,
      font: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
      fixed: Boolean(node.closest(fixedText)),
      decorative:
        !artwork &&
        !node.matches(mediaSelector) &&
        !node.querySelector(mediaSelector) &&
        (node.matches("[data-zoom-decoration]") ||
          (node.getAttribute("aria-hidden") === "true" && !node.textContent?.trim())),
      heading: Boolean(node.closest("h1, h2")),
      spacing: spacingProperties.map((name) =>
        Number.parseFloat(style.getPropertyValue(name)),
      ),
      media: artwork || (node.matches(mediaSelector) && !insideArtwork),
      artwork,
      // Full-bleed artwork is a background, not a column to squeeze.
      background: bounds.width >= slide.clientWidth * 0.9,
      width: bounds.width,
      height: bounds.height,
      bounded:
        style.position === "absolute" &&
        style.top !== "auto" &&
        style.bottom !== "auto",
      columns:
        style.display === "grid" &&
        columns.length === 2 &&
        columns.every(Number.isFinite) &&
        children.length === 2 &&
        mediaColumn >= 0
          ? {
              widths: columns,
              // Explicit grid placement can reverse the DOM order.
              mediaColumn: [...children]
                .sort(
                  (a, b) =>
                    a.getBoundingClientRect().left - b.getBoundingClientRect().left,
                )
                .indexOf(children[mediaColumn]),
            }
          : null,
      rows:
        node.dataset.zoomLayout === "panorama" &&
        rows.length === 2 &&
        rows.every(Number.isFinite)
          ? rows
          : null,
    };
  });
  // SVG diagrams scale as a unit, including their labels and geometry.
  const diagrams = [...slide.querySelectorAll<SVGSVGElement>("svg")]
    .filter((node) => !node.closest(fixedText))
    .map((node) => ({
      node,
      width: node.getBoundingClientRect().width,
      height: node.getBoundingClientRect().height,
    }));
  const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.textContent?.trim() && !node.parentElement?.closest("svg, script, style"))
      textNodes.push(node);
  }
  const ranges = textNodes.map((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const clips: HTMLElement[] = [slide];
    let visible = true;
    let parent = node.parentElement;
    while (parent && parent !== slide) {
      const style = getComputedStyle(parent);
      if (
        style.display === "none" ||
        !visibleForFit(parent, style) ||
        (parent.getAttribute("aria-hidden") === "true" &&
          !parent.hasAttribute("data-reveal-pending"))
      )
        visible = false;
      if (
        /(hidden|clip|auto|scroll)/.test(style.overflow) ||
        (style.position === "absolute" &&
          style.top !== "auto" &&
          style.bottom !== "auto") ||
        (style.display !== "inline" &&
          [
            style.borderTopWidth,
            style.borderRightWidth,
            style.borderBottomWidth,
            style.borderLeftWidth,
          ].some((width) => Number.parseFloat(width) > 0))
      )
        clips.push(parent);
      parent = parent.parentElement;
    }
    const block =
      node.parentElement?.closest("h1, h2, h3, p, li, td, th, button") ??
      node.parentElement;
    return { range, clips, block, visible };
  });
  const groups = [
    ...new Set(ranges.filter(({ visible }) => visible).map(({ block }) => block)),
  ].filter(
    (node): node is HTMLElement =>
      node instanceof HTMLElement && !node.closest(fixedText),
  );
  const groupSet = new Set(groups);
  const owner = new Map<HTMLElement, HTMLElement>();
  for (const { node } of measurements) {
    let parent: HTMLElement | null = node;
    while (parent && !groupSet.has(parent)) parent = parent.parentElement;
    if (parent) owner.set(node, parent);
  }
  const groupItems = new Map(
    groups.map((group) => [
      group,
      measurements.filter(({ node, fixed }) => !fixed && owner.get(node) === group),
    ]),
  );
  function geometry() {
    return ranges.map(({ range, clips, visible }) => ({
      rects: visible
        ? [...range.getClientRects()].filter((r) => r.width && r.height)
        : [],
      clips: clips.map((node) => node.getBoundingClientRect()),
    }));
  }
  function overflow(item: ReturnType<typeof geometry>[number]) {
    return item.rects.reduce(
      (worst, rect) =>
        Math.max(
          worst,
          ...item.clips.flatMap((clip) => [
            clip.left - rect.left,
            rect.right - clip.right,
            clip.top - rect.top,
            rect.bottom - clip.bottom,
          ]),
        ),
      0,
    );
  }
  function overlap(a: DOMRect[], b: DOMRect[]) {
    let area = 0;
    for (const first of a) {
      for (const second of b) {
        const width =
          Math.min(first.right, second.right) - Math.max(first.left, second.left) + 4;
        const height =
          Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
        if (width > 2 && height > 2) area += width * height;
      }
    }
    return area;
  }
  const baseline = geometry();
  // Keep artwork visible and reserve its actual footprint when fitting text.
  // Existing intentional overlays (such as a cover title) remain valid.
  const pictures = measurements.filter(
    ({ node, media, background }) =>
      media &&
      !background &&
      node.getClientRects().length &&
      visibleForFit(node),
  );
  const pictureGeometry = () =>
    pictures.map(({ node }) =>
      (node.querySelector("img") ?? node).getBoundingClientRect(),
    );
  const baselinePictures = pictureGeometry();
  const baselinePictureOverlaps = baseline.map(({ rects }) =>
    baselinePictures.map((picture) => overlap(rects, [picture])),
  );
  // Grid tracks can expand beyond an explicitly allocated body even when their
  // text misses the footer's letters. Check panel boxes as well as text ink.
  const panels = measurements
    .filter(({ bounded }) => bounded)
    .flatMap(({ node }) =>
      [...node.children]
        .filter(
          (child) =>
            child instanceof HTMLElement &&
            getComputedStyle(child).position !== "absolute",
        )
        .map((child) => ({ parent: node, child })),
    );
  function panelOverflow() {
    return panels.map(({ parent, child }) =>
      overflow({
        rects: [child.getBoundingClientRect()],
        clips: [parent.getBoundingClientRect()],
      }),
    );
  }
  const baselinePanels = panelOverflow();
  const baselineOverflow = baseline.map(overflow);
  const baselineOverlaps = baseline.map((first, i) =>
    baseline.slice(i + 1).map((second) => overlap(first.rects, second.rects)),
  );
  function fits() {
    if (panelOverflow().some((value, i) => value > baselinePanels[i] + 2)) return false;
    const current = geometry();
    const currentPictures = pictureGeometry();
    for (let i = 0; i < current.length; i++) {
      if (overflow(current[i]) > baselineOverflow[i] + 2) return false;
      for (let j = 0; j < currentPictures.length; j++) {
        if (baselinePictureOverlaps[i][j] > 4) continue;
        if (overlap(current[i].rects, [currentPictures[j]]) > 4) return false;
      }
      for (let j = i + 1; j < current.length; j++) {
        // Inline emphasis and tightly led lines share font bounding boxes;
        // their layout is already governed by the same text formatting context.
        if (ranges[i].block === ranges[j].block) continue;
        if (baselineOverlaps[i][j - i - 1] > 4) continue;
        if (
          overlap(current[i].rects, current[j].rects) >
          baselineOverlaps[i][j - i - 1] + 4
        )
          return false;
      }
    }
    return true;
  }
  function applyType(item: (typeof measurements)[number], percent: number) {
    const scale = percent / 100;
    const fontScale = item.heading && scale > 1 ? 1 + (scale - 1) * 0.45 : scale;
    set(item.node, "font-size", `${item.font * fontScale}px`);
    if (Number.isFinite(item.lineHeight)) {
      set(item.node, "line-height", `${item.lineHeight * fontScale}px`);
    }
  }
  function apply(
    percent: number,
    compression: number,
    imageCompression = 0,
    sizes?: Map<HTMLElement, number>,
  ) {
    const expanded =
      percent > 100 || [...(sizes?.values() ?? [])].some((size) => size > 100);
    const spaceScale = 1 - compression * 0.65;
    const mediaScale = 1 - imageCompression * 0.55;
    for (const item of measurements) {
      if (item.fixed) {
        // Prevent a fixed element from inheriting a zoomed ancestor's type size.
        set(item.node, "font-size", `${item.font}px`);
        if (Number.isFinite(item.lineHeight)) {
          set(item.node, "line-height", `${item.lineHeight}px`);
        }
        continue;
      }
      if (item.decorative && expanded) set(item.node, "opacity", "0");
      // Titles already dominate most slides; spend more room on body text.
      applyType(item, sizes?.get(owner.get(item.node)!) ?? percent);
      item.spacing.forEach((value, i) => {
        if (value > 0) set(item.node, spacingProperties[i], `${value * spaceScale}px`);
      });
      if (imageCompression > 0 && item.media && !item.background) {
        set(item.node, "width", `${item.width * mediaScale}px`);
        set(item.node, "height", `${item.height * mediaScale}px`);
        set(item.node, "object-fit", "contain");
        if (item.artwork) set(item.node, "align-self", "center");
      }
      if (imageCompression > 0 && item.columns) {
        const { widths, mediaColumn } = item.columns;
        const released = widths[mediaColumn] * (1 - mediaScale);
        set(
          item.node,
          "grid-template-columns",
          widths
            .map(
              (width, i) =>
                `${Math.max(0, width + (i === mediaColumn ? -released : released))}px`,
            )
            .join(" "),
        );
      }
      if (imageCompression > 0 && item.rows) {
        const released = item.rows[0] * (1 - mediaScale);
        set(
          item.node,
          "grid-template-rows",
          `${item.rows[0] - released}px ${item.rows[1] + released}px`,
        );
      }
    }
    for (const diagram of imageCompression > 0 ? diagrams : []) {
      if (diagram.node.closest("[data-zoom-decoration]")) continue;
      set(diagram.node, "width", `${diagram.width * mediaScale}px`);
      set(diagram.node, "height", `${diagram.height * mediaScale}px`);
    }
  }

  if (requested < 100) {
    apply(requested, 0);
    const percent = fits() ? requested : 100;
    if (percent === 100) restore();
    slide.classList.remove("measuring-text-zoom");
    return { percent, restore };
  }

  // Replay the same small steps for every request. Once one block fills its
  // space, freeze it and let other blocks continue. No larger request can buy
  // room by shrinking text that already grew at an earlier step.
  const sizes = new Map(groups.map((group) => [group, 100]));
  // Spend empty space before asking illustrations to give up any room.
  const candidates = [
    [0, 0],
    [0.35, 0],
    [0.7, 0],
    [1, 0],
    [1, 0.35],
    [1, 0.7],
    [1, 1],
  ];
  let compression = 0;
  for (let level = 110; level < requested + 10; level += 10) {
    const target = Math.min(level, requested);
    let progressed = false;
    for (let candidate = compression; candidate < candidates.length; candidate++) {
      restore();
      apply(100, candidates[candidate][0], candidates[candidate][1], sizes);
      if (!fits()) continue;
      let grew = false;
      for (const group of groups) {
        const items = groupItems.get(group)!;
        if (!items.length || !group.getClientRects().length) continue;
        const start = sizes.get(group)!;
        if (start >= target) continue;
        let low = start;
        let high = target;
        const grow = (percent: number) =>
          items.forEach((item) => applyType(item, percent));
        grow(high);
        if (fits()) low = high;
        else {
          while (high - low > 1) {
            const middle = Math.floor((low + high) / 2);
            grow(middle);
            if (fits()) low = middle;
            else high = middle;
          }
        }
        grow(low);
        sizes.set(group, low);
        grew ||= low > start;
      }
      if (grew) {
        compression = candidate;
        progressed = true;
      }
      if (groups.every((group) => sizes.get(group) === target)) break;
    }
    if (!progressed) break;
  }
  restore();
  const percent = Math.max(100, ...sizes.values());
  if (percent !== 100)
    apply(100, candidates[compression][0], candidates[compression][1], sizes);
  slide.classList.remove("measuring-text-zoom");
  return { percent, restore };
}
