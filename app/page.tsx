import { WordPractice } from "./components/WordPractice";

export default function Home() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center bg-background py-12">
      <WordPractice />
    </main>
  );
}
