import { createClient } from 'npm:@supabase/supabase-js@2';
import { Resend } from 'npm:resend@4.0.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface EmailRequest {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  templateKey?: string;
  templateVariables?: Record<string, string>;
  userId?: string;
  priority?: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const emailData: EmailRequest = await req.json();

    let htmlBody = emailData.html || '';
    let textBody = emailData.text || '';
    let subject = emailData.subject;

    if (emailData.templateKey) {
      const { data: template } = await supabase
        .from('email_templates')
        .select('*')
        .eq('template_key', emailData.templateKey)
        .eq('is_active', true)
        .single();

      if (template) {
        htmlBody = template.html_body;
        textBody = template.text_body;
        subject = template.subject;

        if (emailData.templateVariables) {
          for (const [key, value] of Object.entries(emailData.templateVariables)) {
            const regex = new RegExp(`{{${key}}}`, 'g');
            htmlBody = htmlBody.replace(regex, value);
            textBody = textBody.replace(regex, value);
            subject = subject.replace(regex, value);
          }
        }
      }
    }

    if (!htmlBody && !textBody) {
      throw new Error('Email must have html or text body');
    }

    const { data: queuedEmail, error: queueError } = await supabase
      .from('email_queue')
      .insert({
        to_email: emailData.to,
        subject: subject,
        html_body: htmlBody,
        text_body: textBody,
        template_key: emailData.templateKey || null,
        template_variables: emailData.templateVariables || {},
        user_id: emailData.userId || null,
        priority: emailData.priority || 5,
        status: 'pending'
      })
      .select()
      .single();

    if (queueError) throw queueError;

    console.log(`Email queued successfully: ${queuedEmail.id}`);

    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!resendApiKey) {
      await supabase.from('email_queue')
        .update({
          status: 'failed',
          error_message: 'RESEND_API_KEY not configured',
          attempts: queuedEmail.attempts + 1
        })
        .eq('id', queuedEmail.id);

      throw new Error('RESEND_API_KEY not configured. Please add your Resend API key to environment variables.');
    }

    try {
      const resend = new Resend(resendApiKey);

      const { data: resendData, error: resendError } = await resend.emails.send({
        from: 'TRIGGERS <notifications@triggers.app>',
        to: [emailData.to],
        subject: subject,
        html: htmlBody,
        text: textBody,
      });

      if (resendError) {
        throw new Error(resendError.message);
      }

      await supabase.from('email_queue')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', queuedEmail.id);

      await supabase.from('email_delivery_log').insert({
        email_queue_id: queuedEmail.id,
        to_email: emailData.to,
        subject: subject,
        status: 'delivered',
        provider_response: {
          provider: 'resend',
          email_id: resendData?.id,
          success: true
        }
      });

      return new Response(
        JSON.stringify({
          success: true,
          emailId: queuedEmail.id,
          resendId: resendData?.id,
          message: 'Email sent successfully via Resend'
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    } catch (sendError: any) {
      await supabase.from('email_queue')
        .update({
          status: queuedEmail.attempts + 1 >= queuedEmail.max_attempts ? 'failed' : 'pending',
          error_message: sendError.message,
          attempts: queuedEmail.attempts + 1
        })
        .eq('id', queuedEmail.id);

      await supabase.from('email_delivery_log').insert({
        email_queue_id: queuedEmail.id,
        to_email: emailData.to,
        subject: subject,
        status: 'failed',
        provider_response: {
          provider: 'resend',
          error: sendError.message,
          success: false
        }
      });

      throw sendError;
    }
  } catch (error) {
    console.error('Error sending email:', error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
