import { Component, type ReactNode } from "react";

/** Keeps the menu usable when a page crashes, e.g. on damaged data. Give it a key per page to reset it. */
export class Boundary extends Component<
  { children: ReactNode },
  { broken: boolean }
> {
  override state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <p role="alert" className="font-bold text-accent">
        Diese Seite kann nicht angezeigt werden, vermutlich sind Daten
        beschädigt. Unter{" "}
        <a href="#/sicherung" className="underline">
          Sicherung
        </a>{" "}
        kannst du eine frühere Sicherung importieren.
      </p>
    );
  }
}
