import { useAppStore } from "./store";

export default function App() {
  const appName = useAppStore((state) => state.appName);

  return (
    <main>
      <h1>{appName}</h1>
    </main>
  );
}
