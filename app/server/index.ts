import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { runsRouter } from './routes/runs';
import { eventsRouter } from './routes/events';
import { reviewsRouter } from './routes/reviews';
import { correctionsRouter } from './routes/corrections';
import { patchesRouter } from './routes/patches';
import { triggerRouter } from './routes/trigger';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/runs', runsRouter);
app.use('/api/events', eventsRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/corrections', correctionsRouter);
app.use('/api/patches', patchesRouter);
app.use('/api/trigger', triggerRouter);

// Serve React build in production
const clientBuild = path.join(__dirname, '../../dist/client');
app.use(express.static(clientBuild));
app.use((_req, res) => {
  const index = path.join(clientBuild, 'index.html');
  res.sendFile(index);
});

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => console.log(`API server → http://localhost:${PORT}`));
