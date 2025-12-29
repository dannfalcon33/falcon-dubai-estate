import "dotenv/config";
import { db, Users, eq } from "astro:db";
import { hashPassword, generateUserId } from "../src/utils/auth";

export default async function seed() {
  const adminPassword = process.env.FALCON_ADMIN_PASSWORD;
  const adminUsername = process.env.FALCON_ADMIN_SUPERUSER || "admin";

  if (!adminPassword) {
    console.warn(
      "⚠️ FALCON_ADMIN_PASSWORD not set in .env. Skipping admin creation."
    );
    return;
  }

  // Check if admin exists
  // Note: simpler to just try insert and ignore unique constraint error, or check count.
  // But astro:db doesn't allow 'ignore' easily.
  // We'll check list.

  const existingAdmin = await db
    .select()
    .from(Users)
    .where(eq(Users.username, adminUsername))
    .get();

  if (!existingAdmin) {
    console.log(`🌱 Creating Admin User: ${adminUsername}...`);
    await db.insert(Users).values({
      id: generateUserId(),
      username: adminUsername,
      password: hashPassword(adminPassword),
      role: "admin",
      createdAt: new Date(),
    });
  } else {
    console.log("ℹ️ Admin user already exists.");
  }
}
