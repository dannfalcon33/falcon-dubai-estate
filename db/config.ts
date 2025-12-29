// db/config.ts
import { defineDb, defineTable, column, NOW } from "astro:db";

const Leads = defineTable({
  columns: {
    id: column.number({ primaryKey: true }),
    nombre: column.text(),
    email: column.text(),
    telefono: column.text(),
    mensaje: column.text({ optional: true }),
    propiedad_interes: column.text({ optional: true }), // Referencia a la casa de lujo
    estado: column.text({ default: "nuevo" }), // nuevo, contactado, cerrado
    fecha: column.date({ default: NOW }),
  },
});

const Users = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    username: column.text({ unique: true }),
    password: column.text(),
    role: column.text(), // 'admin' | 'viewer'
    createdAt: column.date({ default: NOW }),
  },
});

const Sessions = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    userId: column.text({ references: () => Users.columns.id }),
    expiresAt: column.date(),
  },
});

export default defineDb({
  tables: { Leads, Users, Sessions },
});
