import course from "../../data/course.json";
import SlideEditor from "./SlideEditor";
export const metadata = { title: `Slide Studio — ${course.title}` };
export default function EditorPage() {
  return <SlideEditor />;
}
