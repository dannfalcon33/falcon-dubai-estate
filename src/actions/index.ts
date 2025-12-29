// src/actions/index.ts
import { defineAction, ActionError } from "astro:actions";
import { db, Users, Sessions, Leads, eq } from "astro:db";
import {
  verifyPassword,
  hashPassword,
  generateSessionId,
  generateUserId,
} from "../utils/auth";
import { z } from "astro:schema";

const ONE_WEEK_MS = 1000 * 60 * 60 * 24 * 7;

export const server = {
  login: defineAction({
    accept: "form",
    input: z.object({
      username: z.string(),
      password: z.string(),
    }),
    handler: async ({ username, password }, context) => {
      // 1. Buscar usuario
      const user = await db
        .select()
        .from(Users)
        .where(eq(Users.username, username))
        .get();

      if (!user) {
        throw new ActionError({
          code: "UNAUTHORIZED",
          message: "Credenciales inválidas",
        });
      }

      // 2. Verificar password
      const isValid = verifyPassword(password, user.password);
      if (!isValid) {
        throw new ActionError({
          code: "UNAUTHORIZED",
          message: "Credenciales inválidas",
        });
      }

      // 3. Crear sesión
      const sessionId = generateSessionId();
      await db.insert(Sessions).values({
        id: sessionId,
        userId: user.id,
        expiresAt: new Date(Date.now() + ONE_WEEK_MS),
      });

      // 4. Set cookie
      context.cookies.set("falcon_session_id", sessionId, {
        path: "/",
        httpOnly: true,
        secure: import.meta.env.PROD,
        maxAge: ONE_WEEK_MS / 1000,
      });

      return { success: true };
    },
  }),

  logout: defineAction({
    accept: "form",
    handler: async (_, context) => {
      const sessionId = context.cookies.get("falcon_session_id")?.value;
      if (sessionId) {
        await db.delete(Sessions).where(eq(Sessions.id, sessionId));
      }
      context.cookies.delete("falcon_session_id", { path: "/" });
      return { success: true };
    },
  }),

  createLead: defineAction({
    accept: "form",
    input: z.object({
      nombre: z.string(),
      email: z.string().email(),
      telefono: z.string(),
      mensaje: z.string().optional(),
      propiedad_interes: z.string().optional(),
    }),
    handler: async (input) => {
      try {
        await db.insert(Leads).values({
          nombre: input.nombre,
          email: input.email,
          telefono: input.telefono,
          mensaje: input.mensaje,
          propiedad_interes: input.propiedad_interes,
        });
        return { success: true };
      } catch (e) {
        console.error(e);
        throw new ActionError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Error al guardar el lead",
        });
      }
    },
  }),

  createUser: defineAction({
    accept: "form",
    input: z.object({
      username: z.string(),
      password: z.string(),
      role: z.enum(["admin", "viewer"]),
    }),
    handler: async (input, context) => {
      // Verify current user is admin
      const sessionId = context.cookies.get("falcon_session_id")?.value;
      if (!sessionId) {
        throw new ActionError({ code: "UNAUTHORIZED" });
      }

      const session = await db
        .select()
        .from(Sessions)
        .where(eq(Sessions.id, sessionId))
        .get();
      if (!session) throw new ActionError({ code: "UNAUTHORIZED" });

      const user = await db
        .select()
        .from(Users)
        .where(eq(Users.id, session.userId))
        .get();
      if (!user || user.role !== "admin") {
        throw new ActionError({
          code: "FORBIDDEN",
          message: "Solo admin puede crear usuarios",
        });
      }

      // Create user
      try {
        await db.insert(Users).values({
          id: generateUserId(),
          username: input.username,
          password: hashPassword(input.password),
          role: input.role,
          createdAt: new Date(),
        });
        return { success: true };
      } catch (e) {
        throw new ActionError({
          code: "CONFLICT",
          message: "Usuario ya existe o error interno",
        });
      }
    },
  }),
};
