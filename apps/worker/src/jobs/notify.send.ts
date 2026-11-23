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
  const { userId, type, title, message, payload = {}, channels = ['IN_APP'] } = job.data;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    // eslint-disable-next-line no-console
    console.warn(`Cannot send notification: User ${userId} not found`);
    return;
  }

  // 1. In-App Notification (logged to audit / operational logs)
  if (channels.includes('IN_APP')) {
    // eslint-disable-next-line no-console
    console.info(`[IN-APP NOTIFICATION to ${user.email}]: ${title} - ${message}`);
  }

  // 2. Email Notification (Stub for MVP, production connects to Resend/Brevo)
  if (channels.includes('EMAIL') && user.email) {
    // eslint-disable-next-line no-console
    console.info(
      `[EMAIL DISPATCH STUB]: To: ${user.email} | Subject: ${title} | Body: ${message}`
    );
  }
}
