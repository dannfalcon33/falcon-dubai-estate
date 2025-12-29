import { defineMiddleware } from "astro:middleware";
import { db, Sessions, Users, eq } from "astro:db";

const PRIVATE_ROUTES = /^\/dashboard/;

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, cookies, redirect, locals } = context;

  // 1. Verificamos si la ruta actual empieza por "/admin"
  if (PRIVATE_ROUTES.test(url.pathname)) {
    const sessionId = cookies.get("falcon_session_id")?.value;

    if (!sessionId) {
      return redirect("/login");
    }

    // 2. Verificar en DB
    try {
      const session = await db
        .select()
        .from(Sessions)
        .where(eq(Sessions.id, sessionId))
        .get();

      if (!session || session.expiresAt < new Date()) {
        // Sesión inválida o expirada
        return redirect("/login");
      }

      // 3. Obtener usuario (opcional, para guardar en locals)
      const user = await db
        .select()
        .from(Users)
        .where(eq(Users.id, session.userId))
        .get();
      if (!user) {
        return redirect("/login");
      }

      // Guardar en locals si tienes tipado
      locals.user = user;
    } catch (e) {
      console.error("Auth middleware error", e);
      return redirect("/login");
    }
  }

  return next();
});
