import SignUpForm from "@/components/auth/SignUpForm";
import { Metadata } from "next";


export const metadata: Metadata = {
  title: "SignUp Page | AlignAi ",
  description: "This is SignUp Page for AlignAi Admin Dashboard",
  // other metadata
};

export default function SignUp() {
  return <SignUpForm />;
}
