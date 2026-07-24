import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { SetupWizard } from "@/components/study/setup-wizard";

export default async function StudySetupPage() {
  const userId = await requireUserId();
  const semester = await prisma.semester.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <SetupWizard
      existingSemester={
        semester
          ? {
              id: semester.id,
              name: semester.name,
              startDate: semester.startDate.toISOString().slice(0, 10),
              endDate: semester.endDate.toISOString().slice(0, 10),
            }
          : null
      }
    />
  );
}
