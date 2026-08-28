import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface RequestBody {
  emails: string[];
  referralLink: string;
  personalMessage?: string;
  senderName: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { emails, referralLink, personalMessage, senderName }: RequestBody = await req.json();

    if (!emails || emails.length === 0) {
      return new Response(
        JSON.stringify({ error: "Email addresses are required" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (!referralLink) {
      return new Response(
        JSON.stringify({ error: "Referral link is required" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const emailPromises = emails.map(async (email) => {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>You're Invited to TRIGGERS</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #0F0F0F; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td align="center" style="padding: 40px 20px;">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #1A1A1A; border: 1px solid #2A2A2A;">

                  <!-- Header -->
                  <tr>
                    <td style="padding: 40px 40px 20px 40px;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td>
                            <div style="display: flex; align-items: center;">
                              <div style="width: 4px; height: 40px; background-color: #FF4F00;"></div>
                              <h1 style="margin: 0; padding-left: 12px; font-size: 28px; font-weight: 900; color: #FFFFFF; text-transform: uppercase; letter-spacing: 1.5px;">
                                TRIG<span style="color: #FF4F00;">G</span>ERS
                              </h1>
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Personal Message (if provided) -->
                  ${personalMessage ? `
                  <tr>
                    <td style="padding: 0 40px 30px 40px;">
                      <div style="background-color: #2A2A2A; padding: 20px; border-left: 3px solid #FF4F00;">
                        <p style="margin: 0; color: #B8B8B8; font-size: 14px; line-height: 1.6;">
                          <strong style="color: #FFFFFF;">${senderName}</strong> says:
                        </p>
                        <p style="margin: 12px 0 0 0; color: #E0E0E0; font-size: 15px; line-height: 1.6; font-style: italic;">
                          "${personalMessage}"
                        </p>
                      </div>
                    </td>
                  </tr>
                  ` : ''}

                  <!-- Main Content -->
                  <tr>
                    <td style="padding: 0 40px 30px 40px;">
                      <h2 style="margin: 0 0 20px 0; color: #FFFFFF; font-size: 24px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">
                        You're Invited to Join TRIGGERS
                      </h2>
                      <p style="margin: 0 0 16px 0; color: #B8B8B8; font-size: 16px; line-height: 1.6;">
                        ${senderName} has invited you to join TRIGGERS, the civic innovation platform where ideas become reality through collective action.
                      </p>
                      <p style="margin: 0 0 16px 0; color: #B8B8B8; font-size: 16px; line-height: 1.6;">
                        TRIGGERS is built for builders who want to solve real problems. Here's what makes it different:
                      </p>

                      <!-- Features List -->
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin: 24px 0;">
                        <tr>
                          <td style="padding: 12px 0;">
                            <div style="display: flex; align-items: flex-start;">
                              <div style="width: 6px; height: 6px; background-color: #FF4F00; border-radius: 50%; margin-top: 8px; margin-right: 12px; flex-shrink: 0;"></div>
                              <p style="margin: 0; color: #E0E0E0; font-size: 15px; line-height: 1.6;">
                                <strong style="color: #FFFFFF;">Trigger Voting:</strong> Vote on ideas that matter, build momentum for change
                              </p>
                            </div>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 12px 0;">
                            <div style="display: flex; align-items: flex-start;">
                              <div style="width: 6px; height: 6px; background-color: #FF4F00; border-radius: 50%; margin-top: 8px; margin-right: 12px; flex-shrink: 0;"></div>
                              <p style="margin: 0; color: #E0E0E0; font-size: 15px; line-height: 1.6;">
                                <strong style="color: #FFFFFF;">Smart Squads:</strong> Get automatically matched with the right team
                              </p>
                            </div>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 12px 0;">
                            <div style="display: flex; align-items: flex-start;">
                              <div style="width: 6px; height: 6px; background-color: #FF4F00; border-radius: 50%; margin-top: 8px; margin-right: 12px; flex-shrink: 0;"></div>
                              <p style="margin: 0; color: #E0E0E0; font-size: 15px; line-height: 1.6;">
                                <strong style="color: #FFFFFF;">Funding Support:</strong> Access resources to bring your project to life
                              </p>
                            </div>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 12px 0;">
                            <div style="display: flex; align-items: flex-start;">
                              <div style="width: 6px; height: 6px; background-color: #FF4F00; border-radius: 50%; margin-top: 8px; margin-right: 12px; flex-shrink: 0;"></div>
                              <p style="margin: 0; color: #E0E0E0; font-size: 15px; line-height: 1.6;">
                                <strong style="color: #FFFFFF;">Real Impact:</strong> Build solutions that matter to your community
                              </p>
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- CTA Button -->
                  <tr>
                    <td style="padding: 0 40px 40px 40px;" align="center">
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td style="background-color: #FF4F00; text-align: center;">
                            <a href="${referralLink}" target="_blank" style="display: inline-block; padding: 16px 40px; color: #0F0F0F; font-size: 16px; font-weight: 700; text-decoration: none; text-transform: uppercase; letter-spacing: 1.5px;">
                              Join TRIGGERS Now
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Link as text -->
                  <tr>
                    <td style="padding: 0 40px 30px 40px;">
                      <p style="margin: 0 0 8px 0; color: #808080; font-size: 13px; text-align: center;">
                        Or copy and paste this link:
                      </p>
                      <p style="margin: 0; color: #B8B8B8; font-size: 13px; text-align: center; word-break: break-all;">
                        ${referralLink}
                      </p>
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="padding: 30px 40px; border-top: 1px solid #2A2A2A;">
                      <p style="margin: 0; color: #808080; font-size: 12px; line-height: 1.6; text-align: center;">
                        This invitation was sent by ${senderName}. TRIGGERS is a platform for civic innovation and collaborative problem-solving.
                      </p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;

      const textContent = `
You're Invited to Join TRIGGERS

${personalMessage ? `${senderName} says: "${personalMessage}"\n\n` : ''}

${senderName} has invited you to join TRIGGERS, the civic innovation platform where ideas become reality through collective action.

TRIGGERS is built for builders who want to solve real problems. Here's what makes it different:

• Trigger Voting: Vote on ideas that matter, build momentum for change
• Smart Squads: Get automatically matched with the right team
• Funding Support: Access resources to bring your project to life
• Real Impact: Build solutions that matter to your community

Join now using your personal invitation link:
${referralLink}

---
This invitation was sent by ${senderName}.
TRIGGERS - Civic innovation through collective action.
      `;

      return {
        to: email,
        subject: `${senderName} invited you to join TRIGGERS`,
        html: htmlContent,
        text: textContent,
      };
    });

    const emailData = await Promise.all(emailPromises);

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const sendPromises = emailData.map(email =>
      fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(email),
      })
    );

    await Promise.all(sendPromises);

    return new Response(
      JSON.stringify({
        success: true,
        message: `${emails.length} invitation(s) sent successfully`
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error sending referral invites:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to send invitations" }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
