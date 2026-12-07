import type { Metadata } from "next";
import SignIn from "./sign-in";

export const metadata: Metadata = { title: "Log in to 44.01 Calibration" };

export default function SignInPage() {
  return <SignIn />;
}
