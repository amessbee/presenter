import course from "../data/course.json";
import "./globals.css";
export const metadata = { title: course.title };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
