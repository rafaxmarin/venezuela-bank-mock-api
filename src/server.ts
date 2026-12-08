import 'dotenv/config';
import { serve } from '@hono/node-server';
import app from './index.js';

const port = Number(process.env.PORT) || 3000;

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(
      `[Portal Principal Modal] http://localhost:${info.port}/api`,
    );
    console.log(
      `[Swagger UI (Mercantil)] http://localhost:${info.port}/api/docs`,
    );
    console.log(
      `[Swagger Alias]          http://localhost:${info.port}/api/swagger`,
    );
    console.log(
      `[Docs Scalar]            http://localhost:${info.port}/api/scalar`,
    );
    console.log(
      `[OpenAPI JSON]           http://localhost:${info.port}/api/openapi.json`,
    );
    console.log(
      `[Clientes Prueba]        http://localhost:${info.port}/api/mock/clientes`,
    );
  },
);
