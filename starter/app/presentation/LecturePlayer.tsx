"use client";
import Player from "../../.presenter/app/presentation/LecturePlayer";
import { lectureDecks, type LectureDeckId } from "./lectures/registry.generated";

export default function LecturePlayer({ lectureId }: { lectureId: string }) {
  return (
    <Player lectureId={lectureId} deck={lectureDecks[lectureId as LectureDeckId]} />
  );
}
