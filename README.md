# Classroom IQ — Campus Classroom Issue Tracker

Web app for public AV issue reporting and authenticated operations (assignment, maintenance logs, analytics, auto-diagnosis).

## Stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS**
- **SQLite** + **Prisma ORM**
- **bcrypt** + **jose** (JWT) for staff sessions (`classroom_session` httpOnly cookie)

## Setup

```bash
cd campus-classroom-tracker
cp .env.example .env
# Set AUTH_SECRET (16+ chars). Use DATABASE_URL="file:./dev.db" (SQLite file next to prisma/schema.prisma).
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Routes

| Path | Who |
|------|-----|
| `/` | Public landing — link to report form and staff login |
| `/report` | **Anyone** — submit a ticket (name, email, room, symptoms). No password. |
| `/login` | **Administrators & technicians** — email + password only |
| `/dashboard`, `/tickets`, `/rooms`, `/diagnosis`, `/explorer`, `/tickets/new` | Signed-in **ADMIN** or **TECHNICIAN** |
| `/users` | **ADMIN only** — create technician accounts (email + initial password) |

Public submissions are stored with a dedicated portal reporter identity plus `submitterName` / `submitterEmail` on the ticket.

## Seeded staff passwords (change in production)

After `db:seed`:

- **Admin:** `admin@campus.edu` / `Admin12345`
- **Technicians:** `tech1@campus.edu`, `tech2@campus.edu` / `Tech12345`

Instructor/staff/student accounts in the seed have no staff login (passwords are random placeholders); they appear in “reported by” lists for internal tickets only.

## Scripts

- `npm run db:seed` — reseed data (destructive to existing rows in seed order)
- `npm run db:reset` — `prisma db push --force-reset` + seed

## License

Educational / course project use.
