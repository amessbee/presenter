import Link from "next/link";
import lectures from "../../../data/lectures.json";

/** Follow the same order as the course overview, including numbering gaps. */
export function LectureNavigation({ lectureId }: { lectureId: string }) {
  const index = lectures.findIndex((lecture) => lecture.id === lectureId);
  const next = index < 0 ? undefined : lectures[index + 1];
  return (
    <nav className="lecture-navigation" aria-label="Lecture navigation">
      <Link href="/">All lectures</Link>
      {next && (
        <Link href={`/lectures/${next.id}`} title={next.title}>
          Next: Lecture {Number(next.id)} <span aria-hidden="true">→</span>
        </Link>
      )}
    </nav>
  );
}
