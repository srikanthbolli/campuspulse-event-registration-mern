import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { seedSampleData } from './seed/seedData.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDatabase();
  const seedResult = await seedSampleData();
  if (seedResult.seeded) {
    console.log(
      `Seeded initial records: ${seedResult.students} students, ${seedResult.events} events, ${seedResult.registrations} registrations`
    );
  }

  const app = createApp();
  const server = app.listen(PORT, () => {
    console.log(`College Event Registration API listening on http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
