import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { z } from "zod";
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
async function main() {
  const email = z.email().parse(process.env.ADMIN_EMAIL).toLowerCase();
  await db.user.upsert({
    where: { email },
    create: { email, role: "SUPER_ADMIN" },
    update: {},
  });
}
main().finally(() => db.$disconnect());
