import course from "../data/course.json";
import lectures from "../data/lectures.json";
export default function Home() {
  return (
    <main className="course-home">
      <h1>{course.title}</h1>
      <p>{course.instructor}</p>
      <ol>
        {lectures.map((l) => (
          <li key={l.id}>
            <a href={`/lectures/${l.id}`}>{l.title}</a>
          </li>
        ))}
      </ol>
      <a href="/editor">Open slide editor</a>
    </main>
  );
}
