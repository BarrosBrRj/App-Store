import serverless from 'serverless-http';
import { createApp } from '../../src/server/createApp';

const app = createApp();

export const handler = serverless(app);
