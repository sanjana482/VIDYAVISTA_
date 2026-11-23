import { redirect } from "next/navigation";

export default function DaySchoolsRedirect() {
  redirect("/schools?type=Day+Schools");
}
