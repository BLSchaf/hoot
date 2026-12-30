import { useEffect, useState, useSyncExternalStore } from "react";
import { goTo, useRoute } from "./router.ts";
import type { TrainingWithTargets } from "./data/types.ts";
import { useTrainings } from "./data/database.ts";
import { Icon } from "./components/Icon.tsx";
import { HomeScreen } from "./screens/HomeScreen.tsx";
import { AnalysisScreen } from "./screens/AnalysisScreen.tsx";
import { TrainingScreen } from "./screens/TrainingScreen.tsx";
import { TargetScreen } from "./screens/TargetScreen.tsx";
import { SchoolScreen } from "./school/SchoolScreen.tsx";
import { ScanSheet } from "./screens/ScanSheet.tsx";
import { currentLanguage, onLanguageChange, text } from "./language/language.ts";

/** Which training the next scan belongs to. "today" = find it by itself. */
type ScanFor = "today" | TrainingWithTargets | null;

export function App() {
  const route = useRoute();
  useSyncExternalStore(onLanguageChange, currentLanguage); // draw everything again in the new language
  const trainings = useTrainings();
  const [scanFor, setScanFor] = useState<ScanFor>(null);
  const address = JSON.stringify(route);
  useEffect(() => {
    scrollTo(0, 0);
    setScanFor(null);
  }, [address]);

  if (!trainings) return null; // the database answers within milliseconds

  const isEditor = route.screen === "newTarget" || route.screen === "editTarget";
  const isLesson = route.screen === "school" && route.lesson !== null;
  return (
    <>
      <main className={`screen screen-${route.screen}`}>
        {route.screen === "home" && <HomeScreen trainings={trainings} />}
        {route.screen === "analysis" && <AnalysisScreen trainings={trainings} trainingId={route.trainingId} />}
        {route.screen === "school" && <SchoolScreen lesson={route.lesson} />}
        {route.screen === "training" && (
          <TrainingScreen
            key={route.id} training={trainings.find((t) => t.id === route.id)} trainings={trainings}
            onAddTarget={setScanFor}
          />
        )}
        {isEditor && (
          <TargetScreen key={address} route={route} trainings={trainings} onScanNext={() => setScanFor("today")} />
        )}
      </main>
      {!isEditor && !isLesson && (
        <nav className="bottom-bar" aria-label={text.common.mainMenu}>
          <NavButton icon="home" label={text.common.home} path="/" active={route.screen === "home"} />
          <button className="scan-button" onClick={() => setScanFor("today")}>
            <Icon name="camera" size={30} />
            <span>{text.common.scan}</span>
          </button>
          <NavButton icon="chart" label={text.common.analysis} path="/analysis" active={route.screen === "analysis"} />
        </nav>
      )}
      {scanFor && <ScanSheet training={scanFor === "today" ? null : scanFor} onClose={() => setScanFor(null)} />}
    </>
  );
}

function NavButton({ icon, label, path, active }: {
  icon: "home" | "chart"; label: string; path: string; active: boolean;
}) {
  return (
    <button className="nav-button" aria-current={active ? "page" : undefined} onClick={() => goTo(path)}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}
