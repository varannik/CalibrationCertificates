import type { ReactNode } from "react";
import PublicScene from "./scene";

// The front page, sign-in and signed-out share this layout, so the 3D rings stay mounted as people move between them.
export default function PublicLayout({ children }: { children: ReactNode }) {
  return <PublicScene>{children}</PublicScene>;
}
