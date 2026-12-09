import course from "../../../data/course.json";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import lectures from "../../../data/lectures.json";
import LecturePlayer from "../../presentation/LecturePlayer";

type LecturePageProps = {
  params: Promise<{ lecture: string }>;
};

function findLecture(value: string) {
  return lectures.find((lecture) => lecture.id === value || lecture.slug === value);
}

export function generateStaticParams() {
  return lectures.map((lecture) => ({ lecture: lecture.id }));
}

export async function generateMetadata({
  params,
}: LecturePageProps): Promise<Metadata> {
  const { lecture: value } = await params;
  const lecture = findLecture(value);
  if (!lecture) return {};
  return {
    title: `Lecture ${lecture.id}: ${lecture.title} — ${course.title}`,
    description: lecture.subtitle,
  };
}

export default async function LecturePage({ params }: LecturePageProps) {
  const { lecture: value } = await params;
  const lecture = findLecture(value);
  if (!lecture) notFound();
  return <LecturePlayer lectureId={lecture.id} />;
}
