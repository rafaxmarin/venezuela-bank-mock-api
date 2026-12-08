import { Hono } from 'hono';
import { OpenAPIHono } from '@hono/zod-openapi';
import { apiReference } from '@scalar/hono-api-reference';
import { cors } from 'hono/cors';
import { renderApiSwitcherModal, renderHomePortalHtml, } from './docs/api-portal.js';
import { mercantilSwaggerMiddleware } from './docs/mercantil-swagger.js';
import { banescoRoutes } from './features/banesco/banesco.routes.js';
import { bdvRoutes } from './features/bdv/bdv.routes.js';
import { mercantilRoutes } from './features/mercantil/mercantil.routes.js';
import { accountsRoutes } from './features/mock-accounts/accounts.routes.js';
import { getStorageMode } from './features/mock-accounts/accounts.service.js';
import { v1Routes } from './features/unified-v1/v1.routes.js';
const api = new OpenAPIHono().basePath('/api');
api.use('*', cors({
    origin: '*',
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: [
        'Content-Type',
        'Authorization',
        'X-IBM-Client-Id',
    ],
}));
api.get('/health', (c) => {
    return c.json({
        ok: true,
        service: 'venezuela-bank-mock-api',
        storage: getStorageMode(),
        timestamp: new Date().toISOString(),
    });
});
// Rutas por feature
api.route('/', accountsRoutes);
api.route('/', mercantilRoutes);
api.route('/', banescoRoutes);
api.route('/', bdvRoutes);
api.route('/', v1Routes);
// Especificación OpenAPI 3.1
api.doc('/openapi.json', {
    openapi: '3.1.0',
    info: {
        title: 'Venezuela Bank Mock API (Mercantil, Banesco & BDV)',
        version: '1.0.0',
        description: 'Mock Server serverless para pruebas de integración bancaria venezolana (Banco Mercantil 0105, Banesco 0134 y Banco de Venezuela 0102) con validación de identidad y descuento de saldos en tiempo real.',
    },
    servers: [
        {
            url: '/',
            description: 'Servidor actual (Local / Vercel)',
        },
    ],
});
// Página principal con modal selector de APIs
api.get('/', (c) => c.html(renderHomePortalHtml()));
// Documentación principal Swagger UI con tema Banco Mercantil + modal selector
api.get('/docs', mercantilSwaggerMiddleware);
api.get('/swagger', mercantilSwaggerMiddleware);
// Interfaz alternativa en Scalar + botón/modal selector de APIs
const scalarHandler = apiReference({
    theme: 'kepler',
    pageTitle: 'Venezuela Bank Mock API — Scalar',
    spec: {
        url: '/api/openapi.json',
    },
});
api.get('/scalar', async (c, next) => {
    const scalarRes = await scalarHandler(c, next);
    if (!scalarRes) {
        return c.text('No se pudo renderizar Scalar UI', 500);
    }
    const html = await scalarRes.text();
    const injected = html.replace('</body>', `${renderApiSwitcherModal({
        currentView: 'scalar',
        openByDefault: false,
        showFloatingTrigger: true,
    })}</body>`);
    return c.html(injected);
});
const app = new Hono();
app.get('/', (c) => c.html(renderHomePortalHtml()));
app.route('/', api);
// Manejo global de rutas no encontradas
app.notFound((c) => {
    return c.json({
        ok: false,
        error: 'NOT_FOUND',
        message: `La ruta '${c.req.path}' no existe en el Mock Server.`,
        docs: '/api/docs',
    }, 404);
});
// Manejo global de errores en JSON
app.onError((err, c) => {
    console.error('[BankMockAPI Error]', err);
    return c.json({
        ok: false,
        error: 'INTERNAL_SERVER_ERROR',
        message: err.message || 'Error interno inesperado en el servidor.',
    }, 500);
});
export default app;
