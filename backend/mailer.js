const sendWithGmail = async ({ to, subject, text }) => {
  const res = await fetch(process.env.GMAIL_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, subject, text }),
    signal: AbortSignal.timeout(20000)
  });
  const body = await res.text();
  if (!res.ok || body !== "ok") throw new Error(`Gmail script failed with status ${res.status}`);
};

const sendWithSendGrid = async ({ to, subject, text }, sandbox = false) => {
  const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: process.env.FROM_EMAIL },
      subject,
      content: [{ type: "text/plain", value: text }],
      mail_settings: { sandbox_mode: { enable: sandbox } }
    }),
    signal: AbortSignal.timeout(20000)
  });
  if (!res.ok) throw new Error(`SendGrid failed with status ${res.status}: ${await res.text()}`);
};

const sendMail = (mail) => process.env.GMAIL_SCRIPT_URL ? sendWithGmail(mail) : sendWithSendGrid(mail);

const checkMailer = async () => {
  if (process.env.GMAIL_SCRIPT_URL) return console.log("Mailer: Gmail");
  try {
    await sendWithSendGrid({ to: process.env.FROM_EMAIL, subject: "Check", text: "Check" }, true);
    console.log("Mailer: SendGrid ready");
  } catch (err) {
    console.error("Mailer: SendGrid not working.", err.message);
  }
};

module.exports = { sendMail, checkMailer };
