import { useSyncExternalStore } from "react";

/**
 * The current screen is the part after # in the address. This way the back
 * button of the phone works, and any simple web server can host the app.
 */
export type Route =
  | { screen: "home" }
  | { screen: "analysis"; trainingId: string | null }
  | { screen: "school"; lesson: string | null }
  | { screen: "training"; id: string }
  | { screen: "editTarget"; id: string }
  | { screen: "newTarget"; fromPhoto: boolean; targetTypeId: string; gunId: string | null; trainingId: string | null };

export function useRoute(): Route {
  const hash = useSyncExternalStore(
    (changed) => {
      addEventListener("hashchange", changed);
      return () => removeEventListener("hashchange", changed);
    },
    () => location.hash,
  );
  return parse(hash);
}

export function parse(hash: string): Route {
  const [path, query] = hash.replace(/^#\/?/, "").split("?");
  const [name, id] = path.split("/");
  const params = new URLSearchParams(query);
  if (name === "analysis") return { screen: "analysis", trainingId: params.get("training") };
  if (name === "school") return { screen: "school", lesson: id ?? null };
  if (name === "training" && id) return { screen: "training", id };
  if (name === "target" && id === "new") {
    return {
      screen: "newTarget",
      fromPhoto: params.get("from") === "photo",
      targetTypeId: params.get("type") ?? "",
      gunId: params.get("gun"),
      trainingId: params.get("training"),
    };
  }
  if (name === "target" && id) return { screen: "editTarget", id };
  return { screen: "home" };
}

export function goTo(path: string, replace = false): void {
  if (replace) location.replace(`#${path}`);
  else location.hash = path;
}

export function goBack(): void {
  if (history.length > 1) history.back();
  else goTo("/", true);
}
