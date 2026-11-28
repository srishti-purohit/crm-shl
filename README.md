# Mini CRM Dashboard

A simple lead tracker. Add, edit and delete leads, search by name or email, filter by status, change a lead's status, and see live counts of total, new and converted leads. Data is stored in a SQLite database, so it stays after a refresh.

## Tech used and why

- **Node.js + Express** for the backend API. It is small and easy to read.
- **SQLite (better-sqlite3)** for the database. It is a real SQL database that lives in one file, so there is nothing external to set up.
- **HTML, CSS and plain JavaScript** for the frontend, with no framework, so every line is easy to explain.

## Run it

    npm install
    npm start

Open http://localhost:3000.

## Database setup

There is nothing to do. On first start the server creates `leads.db` and the `leads` table automatically (see the top of `server.js`).

Table `leads`: id, name, email, phone, business, status (New, Contacted or Converted), created_at.

## API

- GET /api/leads?q=&status= lists leads, with optional search and filter
- GET /api/stats returns the dashboard counts
- POST /api/leads adds a lead
- PUT /api/leads/:id edits a lead, or sends only a status to change just that
- DELETE /api/leads/:id deletes a lead

## Validation and errors

Name, email format, phone format and business name are checked on the server, and the form shows the message. The page shows a loading message, an empty-state message, and a clear error if a request fails.

## Challenges I faced

The hardest part was hosting. The app saves its data in a SQLite file called leads.db, which works perfectly on my laptop, but a hosting service gives your code a temporary computer. On a free plan that file is wiped whenever the server restarts or goes to sleep after being idle, so leads I added disappeared. SQLite also needs a real disk to write to, which rules out hosts like Vercel where every request runs in a short-lived function. I chose Render because it runs a normal Node server, and to keep the live demo useful I added a SEED_DEMO setting that fills an empty database with three sample leads on startup. Keeping data forever would need a paid persistent disk or an external hosted database, which I left out to keep the project simple and free. The app also takes about a minute to wake up on the first visit after being idle.