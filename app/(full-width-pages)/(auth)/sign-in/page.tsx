import SignInForm from "@/components/auth/SignInForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "SignIn Page | AlignAi ",
  description: "This is Signin Page for AlignAi Admin Dashboard",
};

export default function SignIn() {
  return <SignInForm />;
}
