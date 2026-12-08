import { swaggerUI } from '@hono/swagger-ui';
import { renderApiSwitcherModal } from './api-portal.js';
const MERCANTIL_SWAGGER_CSS = `
  :root {
    --mercantil-navy: #003865;
    --mercantil-blue: #004B87;
    --mercantil-orange: #F37021;
    --mercantil-orange-hover: #D95B12;
    --mercantil-bg: #F4F7FA;
    --mercantil-border: #D9E2EC;
  }

  body {
    margin: 0;
    background: var(--mercantil-bg);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  }

  .mercantil-header {
    background: linear-gradient(135deg, var(--mercantil-navy) 0%, var(--mercantil-blue) 100%);
    color: #ffffff;
    border-bottom: 4px solid var(--mercantil-orange);
    padding: 16px 32px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-shadow: 0 2px 10px rgba(0, 56, 101, 0.18);
  }

  .mercantil-brand {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .mercantil-logo {
    width: 42px;
    height: 42px;
    border-radius: 10px;
    background: var(--mercantil-orange);
    color: #ffffff;
    font-weight: 800;
    font-size: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    letter-spacing: -0.5px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  }

  .mercantil-title-group h1 {
    margin: 0;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: 0.2px;
  }

  .mercantil-title-group p {
    margin: 2px 0 0;
    font-size: 12.5px;
    color: #CBD5E1;
  }

  .mercantil-nav {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .mercantil-pill {
    display: inline-block;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    text-decoration: none;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.12);
    border: 1px solid rgba(255, 255, 255, 0.25);
    transition: background 0.15s ease;
  }

  .mercantil-pill:hover {
    background: rgba(255, 255, 255, 0.22);
  }

  .mercantil-pill--accent {
    background: var(--mercantil-orange);
    border-color: var(--mercantil-orange);
  }

  .mercantil-pill--accent:hover {
    background: var(--mercantil-orange-hover);
  }

  /* Ocultar topbar por defecto de Swagger */
  .swagger-ui .topbar {
    display: none;
  }

  .swagger-ui .wrapper {
    max-width: 1220px;
    padding: 0 24px 48px;
  }

  .swagger-ui .info {
    margin: 28px 0 20px;
    background: #ffffff;
    padding: 24px 28px;
    border-radius: 10px;
    border: 1px solid var(--mercantil-border);
    border-left: 5px solid var(--mercantil-navy);
    box-shadow: 0 2px 8px rgba(0, 56, 101, 0.05);
  }

  .swagger-ui .info .title {
    color: var(--mercantil-navy);
    font-weight: 700;
  }

  .swagger-ui .info .title small.version-stamp {
    background: var(--mercantil-orange);
  }

  .swagger-ui .scheme-container {
    background: #ffffff;
    border: 1px solid var(--mercantil-border);
    border-radius: 10px;
    box-shadow: 0 2px 6px rgba(0, 56, 101, 0.04);
    margin: 0 0 20px;
    padding: 16px 24px;
  }

  .swagger-ui .opblock-tag {
    background: #ffffff;
    border: 1px solid var(--mercantil-border);
    border-radius: 8px;
    padding: 12px 18px;
    margin-bottom: 10px;
    color: var(--mercantil-navy);
    font-size: 16px;
    font-weight: 700;
  }

  .swagger-ui .opblock-tag:hover {
    background: #F8FAFC;
    border-color: var(--mercantil-blue);
  }

  .swagger-ui .opblock.opblock-post {
    border-color: var(--mercantil-blue);
    background: rgba(0, 75, 135, 0.03);
    border-radius: 8px;
  }

  .swagger-ui .opblock.opblock-post .opblock-summary-method {
    background: var(--mercantil-navy);
    border-radius: 5px;
  }

  .swagger-ui .opblock.opblock-get {
    border-color: var(--mercantil-orange);
    background: rgba(243, 112, 33, 0.04);
    border-radius: 8px;
  }

  .swagger-ui .opblock.opblock-get .opblock-summary-method {
    background: var(--mercantil-orange);
    border-radius: 5px;
  }

  .swagger-ui .btn.execute {
    background-color: var(--mercantil-navy);
    border-color: var(--mercantil-navy);
    color: #ffffff;
    font-weight: 600;
    border-radius: 6px;
  }

  .swagger-ui .btn.execute:hover {
    background-color: var(--mercantil-orange);
    border-color: var(--mercantil-orange);
  }

  .swagger-ui .btn.authorize {
    color: var(--mercantil-navy);
    border-color: var(--mercantil-navy);
  }

  .swagger-ui .btn.authorize svg {
    fill: var(--mercantil-navy);
  }

  .swagger-ui .filter-container .operation-filter-input {
    border: 1px solid var(--mercantil-border);
    border-radius: 8px;
    padding: 8px 14px;
  }
`;
export const mercantilSwaggerMiddleware = swaggerUI({
    url: '/api/openapi.json',
    title: 'Portal de APIs — Banco Mercantil & Banesco (Sandbox)',
    manuallySwaggerUIHtml: (asset) => `
    <div>
      <header class="mercantil-header">
        <div class="mercantil-brand">
          <div class="mercantil-logo">M</div>
          <div class="mercantil-title-group">
            <h1>Portal de Desarrolladores — Sandbox Bancario VE</h1>
            <p>Simulador Oficial de Pagos Móviles C2P · Mercantil (0105), Banesco (0134) &amp; BDV (0102)</p>
          </div>
        </div>
        <nav class="mercantil-nav">
          <button type="button" class="mercantil-pill mercantil-pill--accent" style="cursor:pointer" onclick="window.__openApiModal()">Elegir API</button>
          <a class="mercantil-pill" href="/api/mock/clientes" target="_blank">Clientes de Prueba</a>
          <a class="mercantil-pill" href="/api/openapi.json" target="_blank">OpenAPI JSON</a>
          <a class="mercantil-pill" href="/api/scalar">Vista Scalar</a>
        </nav>
      </header>
      <div id="swagger-ui"></div>
      ${renderApiSwitcherModal({
        currentView: 'swagger',
        openByDefault: false,
        showFloatingTrigger: true,
    })}
      ${asset.css.map((url) => `<link rel="stylesheet" href="${url}" />`).join('\n')}
      <style>${MERCANTIL_SWAGGER_CSS}</style>
      ${asset.js
        .map((url) => `<script src="${url}" crossorigin="anonymous"></script>`)
        .join('\n')}
      <script>
        window.onload = () => {
          window.ui = SwaggerUIBundle({
            dom_id: '#swagger-ui',
            url: '/api/openapi.json',
            deepLinking: true,
            docExpansion: 'list',
            filter: true,
            persistAuthorization: true,
            displayRequestDuration: true,
            tryItOutEnabled: true
          });
        };
      </script>
    </div>
  `,
});
