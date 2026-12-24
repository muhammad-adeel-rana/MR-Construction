import { db } from "@/server/db";
import { current } from "@/server/auth";
import { privileged, projectScope } from "@/logic";
import { download } from "@/server/storage";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const file = await db.asset.findUnique({ where: { id } });
  const deny = () => new Response(null, { status: 404 });
  if (!file) return deny();
  if (!file.public) {
    const user = await current();
    if (!user) return deny();
    if (
      !privileged(user.role) &&
      (!file.projectId ||
        user.role === "CONTENT_EDITOR" ||
        !(await db.project.count({
          where: { id: file.projectId, ...projectScope(user) },
        })))
    )
      return deny();
  }
  return download(id, file.mime);
}
