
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

const sendWithMailjet = async (
  registration: RegistrationConfirmationDetails,
  subject: string,
  text: string,
  html: string,
): Promise<boolean> => {
  const publicKey = process.env.MJ_APIKEY_PUBLIC;
  const privateKey = process.env.MJ_APIKEY_PRIVATE;
  const fromEmail = process.env.MJ_FROM_EMAIL;
  const fromName = process.env.MJ_FROM_NAME || "Event Platform";

  if (!publicKey || !privateKey || !fromEmail) {
    console.error(
      "Mailjet email delivery failed: required environment variables are missing.",
    );
    return false;
  }

  try {
    const credentials = Buffer.from(
      `${publicKey}:${privateKey}`,
    ).toString("base64");

    const response = await fetch(
      "https://api.mailjet.com/v3.1/send",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          Messages: [
            {
              From: {
                Email: fromEmail,
                Name: fromName,
              },
              To: [
                {
                  Email: registration.email,
                  Name: registration.fullName,
                },
              ],
              Subject: subject,
              TextPart: text,
              HTMLPart: html,
            },
          ],
        }),
      },
    );

    const result = (await response.json()) as {
      Messages?: Array<{
        Status?: string;
        Errors?: Array<{
          ErrorMessage?: string;
        }>;
      }>;
    };

    if (!response.ok || result.Messages?.[0]?.Status !== "success") {
      console.error(
        "Mailjet delivery failed:",
        response.status,
        result.Messages?.[0]?.Errors,
      );
      return false;
    }

    console.log("Registration confirmation email accepted by Mailjet.");
    return true;
  } catch (error) {
    console.error("Mailjet email request failed:", error);
    return false;
  }
};

const sendWithSmtp = async (
  registration: RegistrationConfirmationDetails,
  subject: string,
  text: string,
  html: string,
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

    await transporter.sendMail({
      from,
      to: registration.email,
      subject,
      text,
      html,
    });

    console.log("Registration confirmation email sent through SMTP.");
    return true;
  } catch (error) {
    console.error("SMTP email delivery failed:", error);
    return false;
  }
};

export const sendRegistrationConfirmationEmail = async (
  registration: RegistrationConfirmationDetails,
): Promise<boolean> => {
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

  const subject = `Registration confirmed: ${subjectEventTitle}`;

  const text = `
Hello ${registration.fullName},

Your registration has been confirmed successfully.

Event: ${registration.event.title}
Ticket category: ${registration.ticketCategory.name}
Registration ID: ${registration.id}
Registration date: ${registeredAt}

Thank you for registering!
  `.trim();

  const html = `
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
  `;

  // Production uses Mailjet because hosting providers may block SMTP.
  if (process.env.NODE_ENV === "production") {
    return sendWithMailjet(
      registration,
      subject,
      text,
      html,
    );
  }

  // Local development continues to use the existing Gmail SMTP setup.
  return sendWithSmtp(
    registration,
    subject,
    text,
    html,
  );
};
