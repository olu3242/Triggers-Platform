import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface SigninNotificationRequest {
  userId: string;
  email: string;
  name?: string;
  ipAddress?: string;
  userAgent?: string;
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

    const { userId, email, name, ipAddress, userAgent }: SigninNotificationRequest = await req.json();

    const { data: preferences } = await supabase
      .from('notification_preferences')
      .select('email_signin_alert')
      .eq('user_id', userId)
      .single();

    if (preferences && !preferences.email_signin_alert) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'User has disabled signin alert emails'
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const signinTime = new Date().toLocaleString('en-US', {
      dateStyle: 'full',
      timeStyle: 'long'
    });

    const location = ipAddress || 'Unknown location';

    let device = 'Unknown device';
    if (userAgent) {
      if (userAgent.includes('Mobile')) device = 'Mobile device';
      else if (userAgent.includes('Tablet')) device = 'Tablet';
      else device = 'Desktop browser';
    }

    const emailResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
      },
      body: JSON.stringify({
        to: email,
        templateKey: 'signin_alert',
        templateVariables: {
          name: name || email.split('@')[0],
          signin_time: signinTime,
          location: location,
          device: device
        },
        userId: userId,
        priority: 2
      })
    });

    const emailResult = await emailResponse.json();

    if (!emailResponse.ok) {
      throw new Error(`Failed to send email: ${emailResult.error}`);
    }

    await supabase.from('activity_log').insert({
      user_id: userId,
      action: 'email_sent',
      entity_type: 'notification',
      details: {
        type: 'signin_alert',
        email: email,
        email_id: emailResult.emailId,
        signin_info: {
          time: signinTime,
          location: location,
          device: device
        }
      }
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Signin notification sent successfully',
        emailId: emailResult.emailId
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  } catch (error) {
    console.error('Error sending signin notification:', error);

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
