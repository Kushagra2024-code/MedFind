import { env } from '@medifind/config';
import { prisma } from '@medifind/db';

export interface NotificationJobData {
  userId: string;
  type: string;
  title: string;
  message: string;
  payload?: Record<string, unknown>;
  channels?: ('IN_APP' | 'EMAIL' | 'PUSH')[];
}

export async function notifySendHandler(job: {
  data: NotificationJobData;
}): Promise<void> {
  const { userId, type, title, message, channels = ['IN_APP'] } = job.data;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, isActive: true },
  });

  if (!user || !user.isActive) {
    // eslint-disable-next-line no-console
    console.warn(`Cannot send notification (${type}): User ${userId} missing or inactive`);
    return;
  }

  if (channels.includes('IN_APP')) {
    // eslint-disable-next-line no-console
    console.info(JSON.stringify({ level: 'info', event: 'notification_in_app', type, userId, title }));
  }

  if (channels.includes('EMAIL') && user.email) {
    if (env.EMAIL_API_KEY) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.EMAIL_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: [user.email],
          subject: title,
          text: message,
        }),
      });

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`Email dispatch failed (${response.status}): ${body}`);
      }
    } else {
      // eslint-disable-next-line no-console
      console.info(
        JSON.stringify({
          level: 'info',
          event: 'notification_email_skipped_no_api_key',
          type,
          userId,
          title,
        })
      );
    }
  }
}
