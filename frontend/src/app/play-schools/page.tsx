import { redirect } from "next/navigation";

export default function PlaySchoolsRedirect() {
  redirect("/schools?type=Play+School");
}
