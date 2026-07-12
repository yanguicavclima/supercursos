import nodemailer, { type Transporter } from "nodemailer";

interface SendEmailInput {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
}

class EmailService {
  private transport: Transporter | null = null;

  private getTransport() {
    if (this.transport) {
      return this.transport;
    }

    this.transport =
      process.env.NODE_ENV === "production"
        ? nodemailer.createTransport({
            host: "smtp.resend.com",
            port: 465,
            secure: true,
            auth: {
              user: "resend",
              pass: this.getRequiredEnv("RESEND_API_KEY"),
            },
          })
        : nodemailer.createTransport({
            host: process.env.SMTP_HOST || "localhost",
            port: Number(process.env.SMTP_PORT) || 1025,
          });

    return this.transport;
  }

  private getRequiredEnv(name: "RESEND_API_KEY" | "EMAIL_FROM") {
    const value = process.env[name];
    if (!value) {
      throw new Error(
        `Missing required environment variable "${name}" for sending email in production.`,
      );
    }
    return value;
  }

  async sendEmail(input: SendEmailInput) {
    const from =
      process.env.NODE_ENV === "production"
        ? this.getRequiredEnv("EMAIL_FROM")
        : process.env.EMAIL_FROM || "dev@localhost";

    return this.getTransport().sendMail({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
  }
}

const emailService = new EmailService();

export default emailService;
