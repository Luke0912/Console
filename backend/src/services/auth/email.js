import nodemailer from 'nodemailer';
import { config } from '../../config/index.js';

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.port === 465,
      auth: {
        user: config.email.user,
        pass: config.email.pass,
      },
    });
  }
  return transporter;
}

export async function sendOtpEmail(email, code, type = 'register') {
  const isRegistration = type === 'register';
  const subject = isRegistration
    ? 'Verify Your Email - Document Simplifier'
    : 'Reset Your Password - Document Simplifier';

  const title = isRegistration ? 'Verify Your Email' : 'Reset Your Password';
  const description = isRegistration
    ? 'Use the code below to verify your email and complete registration:'
    : 'Use the code below to reset your password:';

  // In development, just log the OTP
  if (config.nodeEnv === 'development') {
    console.log(`\n📧 ${type.toUpperCase()} OTP for ${email}: ${code}\n`);
    return;
  }

  const mailOptions = {
    from: config.email.from,
    to: email,
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #333;">${title}</h2>
        <p style="color: #666; font-size: 16px;">
          ${description}
        </p>
        <div style="background: #f5f5f5; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #333;">
            ${code}
          </span>
        </div>
        <p style="color: #999; font-size: 14px;">
          This code expires in 5 minutes. If you didn't request this, please ignore this email.
        </p>
      </div>
    `,
  };

  await getTransporter().sendMail(mailOptions);
}
