import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../.env') });
import express from 'express';
import cors from 'cors';
import { GREETING } from '@idlemmo/shared';

import authRoutes from './routes/auth.routes';
import characterRoutes from './routes/character.routes';
import gameRoutes from './routes/game.routes';
import { workerRoutes } from './routes/worker.routes';

import questRoutes from './routes/quest.routes';
import merchantRoutes from './routes/merchant.routes';
import inventoryRoutes from './routes/inventory.routes';
import craftingRoutes from './routes/crafting.routes';
import dungeonRoutes from './routes/dungeon.routes';

import homeRoutes from './routes/home.routes';
import adminRoutes from './routes/admin.routes';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/characters', characterRoutes);
app.use('/game', gameRoutes);
app.use('/game/dungeon', dungeonRoutes);
app.use('/worker', workerRoutes);
app.use('/quests', questRoutes);
app.use('/inventory', inventoryRoutes);
app.use('/merchant', merchantRoutes);
app.use('/crafting', craftingRoutes);
app.use('/home', homeRoutes);
app.use('/admin', adminRoutes);

app.get('/', (req, res) => {
    res.json({ message: 'Idle MMO Server', sharedMessage: GREETING });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
