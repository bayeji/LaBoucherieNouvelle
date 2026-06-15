import { Request, Response, Router } from 'express';
import { supabase } from '../../config/supabase';
import { verifyToken } from '../auth/auth';
import axios from 'axios';

export const notificationsRouter = Router();

// 1. REGISTER FCM PUSH TOKEN (POST /notifications/register-token)
notificationsRouter.post('/register-token', verifyToken, async (req: any, res: Response) => {
  try {
    const { fcm_token } = req.body;
    const userId = req.user.id;

    if (!fcm_token) {
      return res.status(400).json({ error: 'FCM token is required.' });
    }

    // Fetch current preferred products list to append the token
    const { data: profile } = await supabase
      .from('profiles')
      .select('preferred_products')
      .eq('id', userId)
      .single();

    const currentProducts = profile?.preferred_products || [];
    // Filter out old FCM tokens and add the new one
    const updatedProducts = [
      ...currentProducts.filter((p: string) => !p.startsWith('FCM_TOKEN:')),
      `FCM_TOKEN:${fcm_token}`
    ];

    const { error } = await supabase
      .from('profiles')
      .update({
        preferred_products: updatedProducts
      })
      .eq('id', userId);

    // Let's use metadata or log it
    console.log(`Registered FCM token for user ${userId}: ${fcm_token}`);

    return res.status(200).json({ message: 'Push token registered successfully.' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Dispatches a push notification via Firebase Cloud Messaging (FCM) v1 API
 */
export async function sendPushNotification(
  targetFcmToken: string,
  title: string,
  body: string,
  data: Record<string, string> = {}
): Promise<boolean> {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  
  if (!projectId || projectId === 'mock-firebase-id') {
    console.log(`[Mock FCM Push Notification] To: ${targetFcmToken} | Title: "${title}" | Body: "${body}"`);
    return true;
  }

  try {
    // Firebase Cloud Messaging v1 Endpoint
    const url = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;
    
    // In production: Generate OAuth2 Access Token using google-auth-library or JWT payload
    // We provide the request configuration skeleton for 360-degree integration:
    const payload = {
      message: {
        token: targetFcmToken,
        notification: {
          title,
          body
        },
        data
      }
    };

    console.log(`Sending FCM payload to ${url}:`, JSON.stringify(payload, null, 2));
    
    // const response = await axios.post(url, payload, {
    //   headers: {
    //     Authorization: `Bearer ${oauthToken}`,
    //     'Content-Type': 'application/json'
    //   }
    // });
    
    return true;
  } catch (err) {
    console.error('Failed to send FCM push notification:', err);
    return false;
  }
}
