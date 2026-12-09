import { Resend } from "resend";
import { RESEND_API_KEY, CONTACT_TO_EMAIL } from "astro:env/server";

export const prerender = false;

function escapeHtml(value) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function createEmailHtml(name, email, message) {
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");

    return `
<!doctype html>
<html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>New website contact message</title>
    </head>
    <body style="margin:0; padding:20px 12px; background:#151515; font-family:'Segoe UI',Arial,sans-serif; color:#f9fafb;">
        <div style="display:none; max-height:0; overflow:hidden; opacity:0;">New message from ${safeName}: ${safeMessage.replace(/<br>/g, " ")}</div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#151515" style="background-color:#151515;">
            <tr>
                <td align="center">
                    <table role="presentation" width="512" cellspacing="0" cellpadding="0" border="0" bgcolor="#1f1f1f" style="width:100%; max-width:512px; background-color:#1f1f1f; border:1px solid #383838; border-radius:24px; overflow:hidden;">
                        <tr>
                            <td align="center" style="padding:28px 20px 4px;">
                                <div style="width:38px; height:38px; border:1px solid #397f78; border-radius:50%; color:#55A9A0; font-size:21px; line-height:38px; text-align:center;">&#10003;</div>
                                <div style="margin-top:14px; color:#55A9A0; font-size:11px; line-height:16px; font-weight:700; letter-spacing:0.2em;">MESSAGE RECEIVED</div>
                                <div style="margin-top:6px; color:#ffffff; font-size:24px; line-height:30px; font-weight:800; letter-spacing:-0.03em;">New message!</div>
                                <div style="margin-top:6px; color:#d1d5db; font-size:13px; line-height:20px;">Someone reached out through your website contact form.</div>
                            </td>
                        </tr>
                        <tr>
                            <td style="padding:20px 24px 24px;">
                                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                    <tr>
                                        <td style="padding-bottom:14px;">
                                            <div style="margin-bottom:6px; color:#55A9A0; font-size:10px; line-height:14px; font-weight:700; letter-spacing:0.16em;">FROM</div>
                                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#252525" style="background-color:#252525; border:1px solid #383838; border-radius:12px;">
                                                <tr>
                                                    <td style="padding:11px 14px;">
                                                        <div style="color:#ffffff; font-size:14px; line-height:20px; font-weight:700;">${safeName}</div>
                                                        <a href="mailto:${safeEmail}" style="color:#6bc4ba; font-size:13px; line-height:19px; text-decoration:none;">${safeEmail}</a>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>
                                            <div style="margin-bottom:6px; color:#55A9A0; font-size:10px; line-height:14px; font-weight:700; letter-spacing:0.16em;">MESSAGE</div>
                                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#252525" style="background-color:#252525; border:1px solid #383838; border-left:3px solid #55A9A0; border-radius:12px;">
                                                <tr>
                                                    <td style="padding:13px 15px; color:#f3f4f6; font-size:14px; line-height:22px; word-break:break-word;">
                                                        ${safeMessage}
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td align="center" style="padding-top:20px;">
                                            <a href="mailto:${safeEmail}?subject=Re:%20Website%20Contact" style="display:inline-block; padding:10px 20px; background:#55A9A0; border-radius:999px; font-size:13px; line-height:18px; font-weight:700; color:#101716; text-decoration:none;">Reply to ${safeName}</a>
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                    <div style="max-width:512px; margin-top:12px; color:#858585; font-size:11px; line-height:16px;">
                        Sent from your website contact form
                    </div>
                </td>
            </tr>
        </table>
    </body>
</html>`;
}

export async function POST({ request, redirect }) {
    const formData = await request.formData();

    if (formData.get("website")) {
        return redirect("/thanks", 303);
    }

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (
        !name ||
        !emailLooksValid ||
        !message ||
        name.length > 100 ||
        message.length > 2000
    ) {
        return redirect("/error", 303);
    }

    if (!RESEND_API_KEY || !CONTACT_TO_EMAIL) {
        console.error("Missing RESEND_API_KEY or CONTACT_TO_EMAIL");
        return redirect("/error", 303);
    }

    const resend = new Resend(RESEND_API_KEY);
    const { error } = await resend.emails.send({
        from: "Website Contact <onboarding@resend.dev>",
        to: CONTACT_TO_EMAIL,
        replyTo: email,
        subject: "New website contact message",
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
        html: createEmailHtml(name, email, message),
    });

    if (error) {
        console.error(error);
        return redirect("/error", 303);
    }

    return redirect("/thanks", 303);
}