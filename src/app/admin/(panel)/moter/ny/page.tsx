import { Suspense } from "react";
import { createMeeting } from "@/app/admin/actions";
import { AdminTitle } from "@/components/admin-ui";
import { MeetingFields } from "@/components/meeting-fields";
import { Loading } from "@/components/ui";
import { loadAll } from "@/lib/data";

async function Form() {
  const data = await loadAll();
  const nextNumber = Math.max(0, ...data.meetings.map((m) => m.number)) + 1;
  return (
    <form action={createMeeting} className="card flex flex-col gap-4">
      <MeetingFields nextNumber={nextNumber} />
      <div>
        <button className="btn-dark">Opprett møte</button>
      </div>
    </form>
  );
}

export default function NewMeetingPage() {
  return (
    <>
      <AdminTitle title="Nytt møte" />
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </>
  );
}
