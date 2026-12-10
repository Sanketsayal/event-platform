
import nodemailer from "nodemailer";

interface RegistrationConfirmationDetails {
  id: string;
  fullName: string;
  email: string;
  registeredAt: Date;
  ticketCategory: {
    name: string;
  };
  event: {
    title: string;
    slug: string;
  };
}

const escapeHtml = (value: string): string => {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

export const sendRegistrationConfirmationEmail = async (
  registration: RegistrationConfirmationDetails,
): Promise<boolean> => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM;

  if (!host || !port || !user || !pass || !from) {
    console.warn(
      "Registration email skipped: SMTP environment variables are not configured.",
    );
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    const name = escapeHtml(registration.fullName);
    const eventTitle = escapeHtml(registration.event.title);
    const category = escapeHtml(registration.ticketCategory.name);
    const registrationId = escapeHtml(registration.id);

    const registeredAt = new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(registration.registeredAt);

    const subjectEventTitle = registration.event.title
      .replace(/[\r\n]+/g, " ")
      .trim();

    await transporter.sendMail({
      from,
      to: registration.email,
      subject: `Registration confirmed: ${subjectEventTitle}`,
      text: `
Hello ${registration.fullName},

Your registration has been confirmed successfully.

Event: ${registration.event.title}
Ticket category: ${registration.ticketCategory.name}
Registration ID: ${registration.id}
Registration date: ${registeredAt}

Thank you for registering!
      `.trim(),
      html: `
        <!DOCTYPE html>
        <html>
          <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <div style="max-width: 600px; margin: 20px auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #16a34a;">Registration Confirmed!</h2>

              <p>Hello ${name},</p>

              <p>Your registration has been successfully confirmed.</p>

              <h3>Registration Details</h3>

              <p><strong>Event:</strong> ${eventTitle}</p>
              <p><strong>Ticket category:</strong> ${category}</p>
              <p><strong>Registration ID:</strong> ${registrationId}</p>
              <p><strong>Registration date:</strong> ${escapeHtml(registeredAt)}</p>

              <p>Thank you for registering. We look forward to seeing you!</p>
            </div>
          </body>
        </html>
      `,
    });

    return true;
  } catch (error) {
    console.error("Failed to send registration confirmation email:", error);
    return false;
  }
};
