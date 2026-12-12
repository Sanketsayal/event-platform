# Event Platform

A full-stack event management and registration platform that allows organizations to create events, build customized event landing pages, collect registrations, and manage participants from a centralized dashboard.

**Live Application:** https://event-platform-chog.onrender.com  
**GitHub Repository:** https://github.com/Sanketsayal/event-platform

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [Application Workflow](#application-workflow)
5. [Getting Started Locally](#getting-started-locally)
6. [Environment Variables](#environment-variables)
7. [Database Setup](#database-setup)
8. [Running the Application](#running-the-application)
9. [How to Navigate the Application](#how-to-navigate-the-application)
10. [Project Structure](#project-structure)
11. [API Overview](#api-overview)
12. [Production Deployment](#production-deployment)
13. [Security and Validation](#security-and-validation)
14. [Known Limitations and Future Improvements](#known-limitations-and-future-improvements)

---

## Project Overview

Event Platform is designed to simplify event creation and participant management for organizations.

An organization can register an account, create events, customize event landing pages, configure registration forms, define ticket categories, and publish events for public access.

Visitors can open published event pages, review event information, select a ticket category, and register. Organizers can then view registrations, search and filter participants, export participant information, and monitor event performance.

The application follows an organization-scoped architecture, ensuring that authenticated users manage events belonging to their organization.

## Features

### 1. Organization Authentication

- Organization registration.
- User login and logout.
- Password hashing.
- JWT-based authentication.
- HTTP-only authentication cookies.
- Protected dashboard and event-management operations.
- Organization-scoped data access.

### 2. Event Management

- Create events.
- View events belonging to the organization.
- Edit event details.
- Delete events.
- Configure event dates and timezone.
- Configure event venue and online-event information.
- Configure maximum registrations.
- Set registration opening and closing dates.
- Publish and manage event availability.

### 3. Landing Page Builder

Create customized public landing pages for events.

Available capabilities include:

- Configure landing page content.
- Edit section headings and descriptions.
- Enable or disable sections.
- Reorder landing page sections.
- Configure event highlights and other section content.
- Customize landing page appearance and theme.
- Upload hero/banner images.
- Preview landing page changes.
- Publish landing pages for public access.

The landing page supports sections such as:

- Hero
- About
- Schedule
- Speakers/Guests
- Sponsors
- Venue
- FAQs
- Contact

### 4. Dynamic Registration Form Builder

Organizers can configure registration forms for individual events.

Supported field types include:

- Short text
- Long text
- Email
- Phone
- Number
- Dropdown
- Radio buttons
- Checkbox
- Date

Form configuration includes:

- Custom field labels.
- Required and optional fields.
- Dropdown and selection options.
- Field ordering.
- Registration form preview.

The public registration page renders the configured form dynamically.

### 5. Ticket Category Management

Organizers can create and manage multiple ticket categories.

Capabilities include:

- Create ticket categories.
- Edit category details.
- Configure ticket capacity.
- Track registrations against category capacity.
- Prevent registrations when available capacity is exhausted.
- Manage category availability in coordination with event registration settings.

### 6. Public Event Registration

Visitors do not need an organizer account to register for published events.

The registration workflow includes:

1. Open a published event landing page.
2. Review event information.
3. Select an available ticket category.
4. Complete the registration form.
5. Submit registration details.
6. View the registration confirmation.
7. Receive a confirmation email.

The application stores participant information, selected ticket category, registration status, registration date, and custom form answers.

Duplicate registrations using the same email address for an event are prevented.

### 7. Participant Management

Organizers can manage registrations from the dashboard.

Available functionality includes:

- View participant registrations.
- Search participants by name, email, or phone.
- Filter registrations by ticket category.
- Filter registrations by registration date.
- View registration details.
- Cancel registrations.
- Export participant information as CSV.

### 8. Dashboard Analytics

The dashboard provides an overview of event and registration activity, including registration statistics and event-level performance information.

### 9. Email Notifications

Registration confirmation emails are supported.

- Local development uses SMTP.
- Production uses the Mailjet HTTPS API.
- Confirmation emails include relevant registration and event information.

### 10. Image Uploads

Landing page hero images can be uploaded.

- Local development supports local image storage.
- Production uses Cloudinary for persistent image storage.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Build Tool | Vite |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js |
| API Framework | Express.js |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Authentication | JWT, HTTP-only cookies |
| Validation | Zod |
| Password Hashing | bcryptjs |
| Image Storage | Cloudinary |
| Local Email | Nodemailer / SMTP |
| Production Email | Mailjet API |
| Deployment | Render |
| Database Hosting | Neon |

---

## Application Workflow

The main application workflow is:

1. An organization creates an account.
2. The organization logs in.
3. The organizer creates an event.
4. The organizer configures event registration settings.
5. Ticket categories are created.
6. The landing page is customized.
7. The registration form is configured.
8. The organizer previews and publishes the event.
9. Visitors access the public event page.
10. Visitors submit registrations.
11. The system validates registration availability and saves participant information.
12. Confirmation information is displayed and an email is sent.
13. Organizers manage registrations from the dashboard.

---

## Getting Started Locally

Follow these instructions to run the application on your development machine.

### Prerequisites

Install the following software:

- Node.js (recommended: Node.js 22 LTS)
- npm
- Git
- PostgreSQL

You can verify the installations:

```bash
node --version
npm --version
git --version
psql --version
```

### 1. Clone the repository

```bash
git clone https://github.com/Sanketsayal/event-platform.git

cd event-platform
```

### 2. Install backend dependencies

From the project root:

```bash
npm ci
```

### 3. Install frontend dependencies

```bash
npm --prefix client ci
```

### 4. Create a PostgreSQL database

Create a local PostgreSQL database named:

```text
event_platform
```

For example, using PostgreSQL:

```sql
CREATE DATABASE event_platform;
```

Make sure your PostgreSQL server is running and that you have the correct database username and password.

### 5. Configure environment variables

Copy the example environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

Open `.env` and configure the required values.

See [Environment Variables](#environment-variables) for details.

### 6. Generate Prisma Client

From the project root:

```bash
npm run prisma:generate
```

This generates the Prisma Client used by the backend.

### 7. Apply database migrations

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

This applies the existing database migrations and creates the required database tables.

For a fresh local database, verify the migration status:

```bash
npx prisma migrate status --config prisma7.config.ts
```

The database should report that the schema is up to date.

---

## Environment Variables

The application uses environment variables to configure database access, authentication, image storage, and email delivery.

Example configuration:

```env
NODE_ENV=development
PORT=5000

# PostgreSQL
DATABASE_URL="postgresql://username:password@localhost:5432/event_platform"
DIRECT_URL="postgresql://username:password@localhost:5432/event_platform"

# Authentication
JWT_SECRET="replace_with_a_long_random_secret"

# Cloudinary
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""

# Local development email (Gmail SMTP)
SMTP_HOST=""
SMTP_PORT=587
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM=""

# Production email (Mailjet)
MJ_APIKEY_PUBLIC=""
MJ_APIKEY_PRIVATE=""
MJ_FROM_EMAIL=""
MJ_FROM_NAME="Event Platform"
```

### Variable descriptions

| Variable | Description |
|---|---|
| `NODE_ENV` | Application environment |
| `PORT` | Backend server port |
| `DATABASE_URL` | PostgreSQL connection URL used by the application |
| `DIRECT_URL` | Direct PostgreSQL connection used by Prisma migrations |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password or Gmail app password |
| `SMTP_FROM` | Sender email address |
| `MJ_APIKEY_PUBLIC` | Mailjet public API key |
| `MJ_APIKEY_PRIVATE` | Mailjet private API key |
| `MJ_FROM_EMAIL` | Verified Mailjet sender email |
| `MJ_FROM_NAME` | Email sender display name |

**Important:**

- For local development, `DATABASE_URL` and `DIRECT_URL` can point to the same local PostgreSQL database.
- Use a strong, randomly generated JWT secret.
- Configure Gmail SMTP credentials if you want to test local confirmation emails.
- Configure Cloudinary if you want to use cloud-based image storage locally.
- Production email uses Mailjet rather than SMTP.
- Never commit `.env` or expose API keys, database passwords, or JWT secrets.
- Keep `.env.example` limited to placeholder values.

---

## Running the Application

The application runs as two development servers.

### Terminal 1: Start the backend

From the project root:

```bash
npm run dev
```

The backend starts on:

```text
http://localhost:5000
```

Verify the backend:

```text
http://localhost:5000/health
```

Expected response:

```json
{
  "status": "ok",
  "message": "Event Platform API is running"
}
```

You can also verify database connectivity:

```text
http://localhost:5000/health/db
```

### Terminal 2: Start the frontend

Open another terminal:

```bash
cd client
npm run dev
```

Vite starts the frontend, normally at:

```text
http://localhost:5173
```

Open that URL in your browser.

The frontend development server proxies API requests to the backend.

### Production build

To verify that both frontend and backend can be built:

From the project root:

```bash
npm run build
```

This performs:

1. Prisma Client generation.
2. Backend TypeScript type checking.
3. Frontend dependency installation.
4. Frontend TypeScript compilation.
5. Vite production build.

The frontend production output is generated in:

```text
client/dist
```

---

## How to Navigate the Application

### 1. Organization Registration

Open the application in your browser.

Navigate to the organization registration screen and provide the required organization and user details.

After successful registration, use your credentials to log in.

### 2. Login

Open the login screen and enter your registered email and password.

After successful authentication, you are redirected to the organization dashboard.

The authenticated session is maintained using an HTTP-only cookie.

### 3. Dashboard

The dashboard is the central area for managing the organization and its events.

From the dashboard, you can:

- View event information.
- Monitor registration statistics.
- Access event management.
- Open participant management.
- Navigate to event configuration features.

### 4. Create an Event

Navigate to the event creation option from the dashboard.

Enter the event information, including:

- Event title.
- Description.
- Start and end dates.
- Timezone.
- Venue or online-event information.
- Registration limit and registration window, where applicable.

Save the event to create it.

New events are initially created as drafts.

### 5. Configure Ticket Categories

Open the event's ticket category management section.

Create the categories that participants can select during registration.

Configure category names, descriptions, and capacity.

The system tracks registrations against the available capacity.

### 6. Configure the Registration Form

Open the registration form builder for the event.

Add the fields required from participants.

For each field, configure:

- Field type.
- Display label.
- Required or optional status.
- Selection options, where applicable.

Use the form preview to review how the registration form will appear to visitors.

Save the configuration.

### 7. Customize the Landing Page

Open the event's landing page editor.

Customize the page content and appearance.

You can:

- Update headings and descriptions.
- Edit section content.
- Add or remove supported sections.
- Change section ordering.
- Enable or disable sections.
- Customize the theme.
- Upload a hero/banner image.

Use the live preview to check the page before publishing.

### 8. Publish the Event

After configuring the event, landing page, ticket categories, and registration form, publish the event.

The application makes the public event page available through its event URL.

Share the public URL with participants.

### 9. Public Registration

Open the published event URL in a logged-out browser or an incognito window.

A visitor can:

1. Read the event information.
2. Select a ticket category.
3. Complete the registration form.
4. Submit the registration.

The application saves the registration and displays a confirmation.

### 10. Manage Participants

Return to the organizer dashboard and open the participant management section for the event.

You can:

- Review registrations.
- Search by participant name.
- Search by email or phone.
- Filter by ticket category.
- Filter by registration date.
- View registration information.
- Cancel registrations.
- Export participant records to CSV.

### 11. Review Dashboard Analytics

Use the dashboard to monitor registration statistics and event activity.

This helps organizers understand registration progress and participant activity.

---

## Project Structure

```text
event-platform/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── lib/
│   │   └── ...
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
│
├── prisma/
│   ├── migrations/
│   └── schema.prisma
│
├── src/
│   ├── config/
│   │   └── database.ts
│   ├── controllers/
│   ├── middlewares/
│   ├── routes/
│   ├── services/
│   ├── validators/
│   ├── generated/
│   └── server.ts
│
├── uploads/
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── prisma7.config.ts
└── tsconfig.json
```

### Important directories

| Directory | Responsibility |
|---|---|
| `client/src/components` | Reusable frontend components |
| `client/src/pages` | Frontend application pages |
| `client/src/lib` | Frontend utilities and API helpers |
| `src/config` | Backend configuration |
| `src/controllers` | Request handling and application logic |
| `src/routes` | API route definitions |
| `src/middlewares` | Authentication and error handling |
| `src/services` | Business services, such as email and image uploads |
| `src/validators` | Request validation |
| `prisma` | Database schema and migrations |

Generated Prisma Client files are generated during the build and should not be edited manually.

---

## API Overview

The backend exposes REST API endpoints.

| Base path | Responsibility |
|---|---|
| `/api/auth` | Organization registration, login, and authentication |
| `/api/dashboard` | Dashboard and registration analytics |
| `/api/events` | Event management and ticket category operations |
| `/api/registrations` | Participant registration management |
| `/api/public` | Public event pages and participant registration |

### Health endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check whether the API is running |
| GET | `/health/db` | Check database connectivity |

Most organizer operations require authentication. Public event browsing and registration are designed to be accessible without an organizer login.

---

## Production Deployment

The application is deployed using the following services:

| Service | Purpose |
|---|---|
| Render | Hosts the Node.js backend and React frontend |
| Neon | Hosted PostgreSQL database |
| Cloudinary | Persistent image storage |
| Mailjet | Production email delivery |
| GitHub | Source code repository |

### Live URLs

- Application: https://event-platform-chog.onrender.com
- Repository: https://github.com/Sanketsayal/event-platform

### Deployment process

1. Push the latest changes to the GitHub `master` branch.
2. Render detects the new commit.
3. Render installs dependencies.
4. Prisma Client is generated.
5. Backend TypeScript checks run.
6. Frontend production build runs.
7. Render starts the Express server.
8. Express serves the built React application and API endpoints.

### Render build command

```bash
npm ci --include=dev && npm run build
```

### Render start command

```bash
npm start
```

Production environment variables must be configured in the Render dashboard.

Database migrations should be applied to the production database before deploying schema changes that depend on them:

```bash
npm run prisma:migrate:deploy
```

**Deployment note:** Render's free web service can spin down after inactivity. The first request after an idle period may take longer than usual.

---

## Security and Validation

The application includes several security and data-integrity measures:

- Passwords are hashed before storage.
- Authentication uses JWT tokens in HTTP-only cookies.
- Protected endpoints require authentication.
- Event operations are scoped to the authenticated organization.
- Request data is validated using Zod.
- Registration fields are validated before saving.
- Duplicate participant registrations are prevented for the same event email.
- Ticket category capacity is checked during registration.
- Event registration availability is enforced.
- Database relationships and constraints are managed through Prisma.
- Environment secrets are excluded from version control.

---

## Known Limitations and Future Improvements

Potential improvements for future releases include:

- QR-code-based participant tickets and check-in.
- Additional landing page templates.
- Drag-and-drop landing page section management.
- Advanced reporting and analytics.
- More extensive automated backend and frontend tests.
- Role-based permissions for organization owners, administrators, and members.
- Additional registration field types, including file uploads.
- Enhanced participant communication and reminder workflows.
- Improved event discovery and public event listing.

The application currently focuses on event creation, publishing, registration, and organizer-side participant management.

---

## Contributing

Contributions and suggestions are welcome.

To work on the project:

1. Fork the repository.
2. Create a feature branch.
3. Implement and test your changes.
4. Commit your changes with a meaningful commit message.
5. Open a pull request.

Example:

```bash
git checkout -b feature/your-feature-name

git add .

git commit -m "feat: describe your change"

git push origin feature/your-feature-name
```

---

## License

This project is currently provided for demonstration and evaluation purposes. No separate open-source license has been specified.

---

**Built with React, Node.js, TypeScript, Express, PostgreSQL, and Prisma.**