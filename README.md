# Presenter

Presenter runs interactive course slides, a visual slide editor, pen and
highlighter tools, tablet controls, replay, and PDF export. Each course keeps
its own slides, assets, and pinned Presenter version.

## Create a course

Use Node 22.13 or newer, npm, and Git on macOS or Linux.

    npx @amessbee/presenter@1.0.1 create graph-ml "Graph Machine Learning" "Instructor"
    cd graph-ml
    npm install
    npm run dev

Open the URL printed by the server. Open /editor to edit the course files.
Commit the resulting package-lock.json and use npm ci on subsequent checkouts.

## Teach and author

    npm run lecture:new -- 02 "Node features"
    npm run build
    npm run present
    npm run export:pdf -- 01

Custom TSX slides can import the shared player types and layouts from
../../authoring in a lecture directory. Course settings live in data/course.json
and the lecture catalog lives in data/lectures.json. Keep the course ID stable
to preserve saved annotations.

## Upgrade an existing Presenter course

    npm install --save-exact @amessbee/presenter@1.0.1
    npm run postinstall

Install Chromium with npx playwright install chromium if PDF export cannot
locate a browser. Tablet pairing uses the local presentation server.

## Progressive reveals

Set `revealSteps` on a slide and spread `revealWhen` from `../../authoring` onto each item that appears later. Keep the full list mounted so the presenter can center and fit the finished layout from the first step. Pending items take up space but cannot receive focus or be read by a screen reader.

```tsx
// Use the final step for handouts that omit revealStep.
const step = revealStep ?? 2;
return (
  <ol>
    <li>Which route is shorter?</li>
    <li {...revealWhen(step >= 1)}>Compare the travel times.</li>
    <li {...revealWhen(step >= 2)}>The train saves five minutes.</li>
  </ol>
);
```

## Linked lectures

Use **Shift+G** or the network icon in the controls to open the slide map. **All slides** groups numbered nodes by topic. **Nearby** shows slide previews, with a gold border around the current slide. Choose a preview or an arrow to jump. Each preview uses the last reveal step for that slide, or its first step if you have not visited it yet. You can also type a title or slide number and press Enter. Escape closes the map.

**Backspace** and **Return to** retrace intentional jumps. Paging through an example keeps its starting point on the trail. Revisiting an earlier stop closes that part of the trail. Progress belongs to the current deck session. A reload starts a new session. Annotations and edits use the existing saved course data.

For a custom lecture, export the indexed slides and use the shared authoring controls in your renderer.

```tsx
import { graphLinks, indexGraph, type SlideRendererProps } from "../../authoring";

const graph = indexGraph(
  [
    { anchor: "question", title: "Which route is shorter?", short: "Question", graphGroup: "Routes", timing: "0:01", note: "Take a vote." },
    { anchor: "cost", title: "Travel times", short: "Times", graphGroup: "Routes", timing: "0:02", note: "Add the times." },
    { anchor: "answer", title: "Shortest route", short: "Answer", graphGroup: "Examples", timing: "0:03", note: "Compare the totals." },
  ],
  [["question", "answer"]],
);
export const slides = graph.slides;
const { Link, RelatedLinks, ReturnLink } = graphLinks(graph);

export function renderSlide({ index }: SlideRendererProps) {
  return <article className="slide">
    <ReturnLink />
    <h1>{slides[index].title}</h1>
    <RelatedLinks from={index} />
  </article>;
}
```

Keep anchors unique across the composed deck. Author each pair once for bidirectional links. For one-way links such as an outline, pass a third argument to `indexGraph`, for example `slide => slide.targets`, and render each destination with `<Link from={index} target={anchor} />`. The map adds previous and next destinations automatically. It omits hidden slides and reduces background lines to busy index pages. Active outgoing links stay visible.

Graph decks keep visited slides in memory until the deck unmounts. React state, form values, scroll positions, reveal steps and the built-in figure clock survive a return. Custom timers should clean up their effects when hidden. Live external data and browser-managed embeds can change independently. Courses without anchors keep their normal navigation.

To try a branch in an existing course, run `node scripts/pack-runtime.mjs /path/to/course/vendor` in the presenter checkout. It packs the committed revision and leaves out the new-course generator and optional assets. In the course, install the generated tarball with `npm install --save-exact ./vendor/<filename>.tgz` and run `npm run postinstall`.
