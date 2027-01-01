import { ViewTransition } from "react";

/** Moving between studio pages: the old page slips away while the menu stays put and the new page arrives (studio.css). */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" update="none" share="none">
      {children}
    </ViewTransition>
  );
}
