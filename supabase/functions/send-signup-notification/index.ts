import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface SignupNotificationRequest {
  userId: string;
  email: string;
  name?: string;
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

    const { userId, email, name }: SignupNotificationRequest = await req.json();

    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (!user) {
      console.log('User not found in public.users, calling sync function');
      await supabase.rpc('handle_new_auth_user_manual', { auth_user_id: userId });
    }

    const { data: preferences } = await supabase
      .from('notification_preferences')
      .select('email_signup_welcome')
      .eq('user_id', userId)
      .maybeSingle();

    if (preferences && !preferences.email_signup_welcome) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'User has disabled signup welcome emails'
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const appUrl = Deno.env.get('APP_URL');
    if (!appUrl) throw new Error('APP_URL is not configured');

    const emailResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
      },
      body: JSON.stringify({
        to: email,
        templateKey: 'welcome_signup',
        templateVariables: {
          name: name || email.split('@')[0],
          app_url: appUrl
        },
        userId: userId,
        priority: 1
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
        type: 'signup_welcome',
        email: email,
        email_id: emailResult.emailId
      }
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Signup notification sent successfully',
        emailId: emailResult.emailId
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  } catch (error) {
    console.error('Error sending signup notification:', error);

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
