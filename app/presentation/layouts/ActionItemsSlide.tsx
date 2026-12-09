import course from "../../../data/course.json";
import placeholderLibrary from "../shared/action-item-placeholders.json";

export type ActionItemSelection = {
  forMudassir: string[];
  forClass: string[];
};

function pickThree(items: string[], random: () => number = Math.random) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, 3);
}

export function pickActionItems(
  random: () => number = Math.random,
): ActionItemSelection {
  return {
    forMudassir: pickThree(placeholderLibrary.forMudassir, random),
    forClass: pickThree(placeholderLibrary.forClass, random),
  };
}

function ActionColumn({ heading, actions }: { heading: string; actions: string[] }) {
  return (
    <section>
      <h2>{heading}</h2>
      <ol>
        {actions.map((action, actionIndex) => (
          <li key={action}>
            <span>{String(actionIndex + 1).padStart(2, "0")}</span>
            <p>{action}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function ActionItemsSlide({ items }: { items: ActionItemSelection }) {
  return (
    <article className="slide action-items-slide">
      <header>
        <p className="kicker">ACTION ITEMS · EDIT ME LIVE</p>
        <h1>What happens next?</h1>
      </header>
      <div className="action-items-columns">
        <ActionColumn
          heading={course.instructorActionLabel}
          actions={items.forMudassir}
        />
        <ActionColumn heading="For the Class" actions={items.forClass} />
      </div>
      <p className="action-items-hint">
        Click any line. Replace the nonsense with an actual commitment.
      </p>
      <footer className="slide-footer">
        <span>{course.title.toUpperCase()}</span>
        <span className="footer-name">{course.instructor}</span>
        <span>END?</span>
      </footer>
    </article>
  );
}
