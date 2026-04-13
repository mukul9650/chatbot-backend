import createApp from './app';
import env from './config/env';
import { logger } from './utils/logger';
import subscriptionService from './services/subscription.service';
import http from 'http';
import https from 'https';
import fs from 'fs';

const app = createApp();
const HTTP_PORT = env.PORT;

// Subscription expiration job: run every 24 hours
const SUBSCRIPTION_EXPIRATION_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24h
let subscriptionExpirationJob: ReturnType<typeof setInterval> | null = null;

function runSubscriptionExpirationJob() {
  subscriptionService
    .checkAndExpireSubscriptions()
    .then((result) => {
      if (result.expiredCount > 0) {
        logger.info(`📅 Subscription expiration job: expired ${result.expiredCount} subscription(s)`);
      }
    })
    .catch((err) => {
      logger.error('Subscription expiration job failed', err);
    });

  subscriptionService
    .sendPlanExpiringSoonEmails()
    .then((result) => {
      if (result.sent > 0) {
        logger.info(`📧 Plan expiring soon emails sent: ${result.sent}`);
      }
    })
    .catch((err) => {
      logger.error('Plan expiring soon job failed', err);
    });

  subscriptionService
    .sendTrialEndingSoonEmails()
    .then((result) => {
      if (result.sent > 0) {
        logger.info(`📧 Trial ending soon emails sent: ${result.sent}`);
      }
    })
    .catch((err) => {
      logger.error('Trial ending soon job failed', err);
    });
}

// Start HTTP server
const httpServer = http.createServer(app);

httpServer.listen(HTTP_PORT, () => {
  logger.info(`🌐 HTTP Server running on port ${HTTP_PORT}`);
  logger.info(`📝 Environment: ${env.NODE_ENV}`);
  logger.info(`🔗 API Version: ${env.API_VERSION}`);
  logger.info(`🌐 CORS Origin: ${env.CORS_ORIGIN}`);

  // Start subscription expiration job (run now, then every 24h)
  runSubscriptionExpirationJob();
  subscriptionExpirationJob = setInterval(runSubscriptionExpirationJob, SUBSCRIPTION_EXPIRATION_INTERVAL_MS);
  logger.info(`📅 Subscription expiration job scheduled (every 24h)`);
});

let httpsServer: https.Server | null = null;

// Start HTTPS server if SSL certificates are provided
if (env.SSL_KEY && env.SSL_CERT) {
  try {
    const privateKey = fs.readFileSync(env.SSL_KEY, 'utf8');
    const certificate = fs.readFileSync(env.SSL_CERT, 'utf8');

    const credentials: { key: string; cert: string; ca?: string } = {
      key: privateKey,
      cert: certificate,
    };

    // If CA bundle is provided, include it
    if (env.SSL_CA) {
      credentials.ca = fs.readFileSync(env.SSL_CA, 'utf8');
    }

    const HTTPS_PORT = env.HTTPS_PORT || 5443;
    httpsServer = https.createServer(credentials, app);

    httpsServer.listen(HTTPS_PORT, () => {
      logger.info(`🔒 HTTPS Server running on port ${HTTPS_PORT}`);
    });
  } catch (error) {
    logger.error('❌ Failed to start HTTPS server:', error);
    logger.warn('⚠️ Continuing with HTTP only');
  }
} else {
  logger.warn('⚠️ SSL_KEY or SSL_CERT not provided. HTTPS server not started.');
}

// Graceful shutdown
const gracefulShutdown = (signal: string) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);

  if (subscriptionExpirationJob) {
    clearInterval(subscriptionExpirationJob);
    subscriptionExpirationJob = null;
    logger.info('Subscription expiration job stopped');
  }

  const shutdownPromises: Promise<void>[] = [];

  shutdownPromises.push(
    new Promise<void>(resolve => {
      httpServer.close(() => {
        logger.info('HTTP server closed');
        resolve();
      });
    })
  );

  if (httpsServer) {
    shutdownPromises.push(
      new Promise<void>(resolve => {
        httpsServer!.close(() => {
          logger.info('HTTPS server closed');
          resolve();
        });
      })
    );
  }

  Promise.all(shutdownPromises).then(() => {
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: Error) => {
  logger.error('Unhandled Promise Rejection:', reason);
  gracefulShutdown('unhandledRejection');
});

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

export default httpServer;
