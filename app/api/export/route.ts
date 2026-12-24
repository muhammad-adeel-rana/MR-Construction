import { current } from "@/server/auth";
import { db } from "@/server/db";
import { privileged } from "@/logic";
export async function GET(req: Request) {
  const user = await current();
  if (!user || !privileged(user.role))
    return new Response(null, { status: 403 });
  const kind =
    new URL(req.url).searchParams.get("kind") === "quote" ? "quote" : "contact";
  const items = await db.lead.findMany({
    where: { kind },
    orderBy: { created: "desc" },
    include: { history: true },
  });
  await db.audit.create({
    data: { actor: user.id, action: "export", entity: kind },
  });
  return Response.json(items, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": 'attachment; filename="' + kind + '.json"',
    },
  });
}
