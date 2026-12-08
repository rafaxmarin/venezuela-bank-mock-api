export type PortalView = 'home' | 'swagger' | 'scalar';

interface ApiOption {
  id: string;
  badge: string;
  badgeColor: string;
  title: string;
  subtitle: string;
  swaggerHref: string;
  scalarHref: string;
  directHref?: string;
}

const API_OPTIONS: ApiOption[] = [
  {
    id: 'mercantil',
    badge: '0105',
    badgeColor: '#003865',
    title: 'Banco Mercantil',
    subtitle: 'Pago Móvil C2P, Search y Cifrado AES-128-ECB',
    swaggerHref: '/api/docs#/Banco%20Mercantil%20(0105)',
    scalarHref: '/api/scalar#tag/banco-mercantil-0105',
  },
  {
    id: 'banesco',
    badge: '0134',
    badgeColor: '#007940',
    title: 'Banesco Banco Universal',
    subtitle: 'Confirmación y Vuelto con Bearer Token',
    swaggerHref: '/api/docs#/Banesco%20(0134)',
    scalarHref: '/api/scalar#tag/banesco-0134',
  },
  {
    id: 'bdv',
    badge: '0102',
    badgeColor: '#B91C1C',
    title: 'Banco de Venezuela',
    subtitle: 'Validación y Cobro Pago Móvil C2P',
    swaggerHref: '/api/docs#/Banco%20de%20Venezuela%20(0102)',
    scalarHref: '/api/scalar#tag/banco-de-venezuela-0102',
  },
  {
    id: 'unified',
    badge: 'V1',
    badgeColor: '#F37021',
    title: 'Gateway Unificado (v1)',
    subtitle: 'Enrutamiento dinámico por código SUDEBAN',
    swaggerHref: '/api/docs#/Gateway%20Unificado%20(v1)',
    scalarHref: '/api/scalar#tag/gateway-unificado-v1',
  },
  {
    id: 'clientes',
    badge: 'MOCK',
    badgeColor: '#475569',
    title: 'Clientes y Saldos de Prueba',
    subtitle: 'Consultar los 12 clientes precargados o reiniciar saldos',
    swaggerHref: '/api/docs#/Clientes%20de%20Prueba',
    scalarHref: '/api/scalar#tag/clientes-de-prueba',
    directHref: '/api/mock/clientes',
  },
];

export function renderApiSwitcherModal(options: {
  currentView: PortalView;
  openByDefault?: boolean;
  showFloatingTrigger?: boolean;
}): string {
  const { currentView, openByDefault = false, showFloatingTrigger = true } = options;

  const cardsHtml = API_OPTIONS.map((item) => {
    const primaryHref =
      currentView === 'scalar' ? item.scalarHref : item.swaggerHref;

    return `
      <div class="ve-modal-card">
        <div class="ve-modal-card-top">
          <span class="ve-modal-badge" style="background:${item.badgeColor}">${item.badge}</span>
          <div>
            <h3>${item.title}</h3>
            <p>${item.subtitle}</p>
          </div>
        </div>
        <div class="ve-modal-card-actions">
          <a href="${item.swaggerHref}" onclick="window.__closeApiModal && window.__closeApiModal()" class="ve-btn ve-btn-navy">Abrir en Swagger</a>
          <a href="${item.scalarHref}" onclick="window.__closeApiModal && window.__closeApiModal()" class="ve-btn ve-btn-orange">Abrir en Scalar</a>
          ${
            item.directHref
              ? `<a href="${item.directHref}" target="_blank" class="ve-btn ve-btn-ghost">Ver JSON</a>`
              : `<a href="${primaryHref}" onclick="window.__closeApiModal && window.__closeApiModal()" class="ve-btn ve-btn-ghost">Ir directo</a>`
          }
        </div>
      </div>
    `;
  }).join('\n');

  return `
    <style>
      .ve-switcher-fab {
        position: fixed;
        bottom: 22px;
        right: 22px;
        z-index: 9998;
        background: linear-gradient(135deg, #003865 0%, #004B87 100%);
        color: #ffffff;
        border: 2px solid #F37021;
        border-radius: 999px;
        padding: 11px 18px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(0, 56, 101, 0.35);
        display: flex;
        align-items: center;
        gap: 8px;
        transition: transform 0.15s ease, background 0.15s ease;
      }
      .ve-switcher-fab:hover {
        transform: translateY(-2px);
        background: #F37021;
        border-color: #ffffff;
      }
      .ve-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(0, 26, 48, 0.72);
        backdrop-filter: blur(5px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .ve-modal-backdrop.is-open {
        display: flex;
      }
      .ve-modal-dialog {
        width: 100%;
        max-width: 820px;
        max-height: 90vh;
        overflow-y: auto;
        background: #F8FAFC;
        border-radius: 16px;
        border-top: 5px solid #F37021;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
        color: #0F172A;
      }
      .ve-modal-header {
        background: linear-gradient(135deg, #003865 0%, #004B87 100%);
        color: #ffffff;
        padding: 20px 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .ve-modal-header h2 {
        margin: 0;
        font-size: 19px;
        font-weight: 700;
      }
      .ve-modal-header p {
        margin: 4px 0 0;
        font-size: 13px;
        color: #CBD5E1;
      }
      .ve-modal-close {
        background: rgba(255, 255, 255, 0.14);
        border: 1px solid rgba(255, 255, 255, 0.25);
        color: #ffffff;
        width: 34px;
        height: 34px;
        border-radius: 8px;
        font-size: 18px;
        cursor: pointer;
        line-height: 1;
      }
      .ve-modal-close:hover {
        background: #F37021;
        border-color: #F37021;
      }
      .ve-modal-body {
        padding: 20px 24px 24px;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
        gap: 14px;
      }
      .ve-modal-card {
        background: #ffffff;
        border: 1px solid #E2E8F0;
        border-radius: 12px;
        padding: 16px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 14px;
        box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
      }
      .ve-modal-card-top {
        display: flex;
        align-items: flex-start;
        gap: 12px;
      }
      .ve-modal-badge {
        color: #ffffff;
        font-size: 11px;
        font-weight: 800;
        padding: 5px 9px;
        border-radius: 8px;
        letter-spacing: 0.4px;
        flex-shrink: 0;
      }
      .ve-modal-card-top h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        color: #003865;
      }
      .ve-modal-card-top p {
        margin: 4px 0 0;
        font-size: 12.5px;
        color: #475569;
        line-height: 1.4;
      }
      .ve-modal-card-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .ve-btn {
        text-decoration: none;
        font-size: 12px;
        font-weight: 600;
        padding: 7px 11px;
        border-radius: 7px;
        transition: opacity 0.15s ease, background 0.15s ease;
      }
      .ve-btn-navy {
        background: #003865;
        color: #ffffff;
      }
      .ve-btn-navy:hover {
        background: #004B87;
      }
      .ve-btn-orange {
        background: #F37021;
        color: #ffffff;
      }
      .ve-btn-orange:hover {
        background: #D95B12;
      }
      .ve-btn-ghost {
        background: #F1F5F9;
        color: #1E293B;
      }
      .ve-btn-ghost:hover {
        background: #E2E8F0;
      }
      .ve-modal-footer {
        padding: 12px 24px 18px;
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        border-top: 1px solid #E2E8F0;
        font-size: 12px;
        color: #64748B;
      }
      .ve-modal-footer-links {
        display: flex;
        gap: 10px;
      }
    </style>

    ${
      showFloatingTrigger
        ? `<button type="button" class="ve-switcher-fab" onclick="window.__openApiModal()">
            <span>&#9776;</span> Elegir API / Docs
          </button>`
        : ''
    }

    <div id="ve-api-modal" class="ve-modal-backdrop ${openByDefault ? 'is-open' : ''}" onclick="if (event.target === this) window.__closeApiModal()">
      <div class="ve-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="ve-modal-title">
        <div class="ve-modal-header">
          <div>
            <h2 id="ve-modal-title">Selector de APIs — Sandbox Bancario Venezuela</h2>
            <p>Elige el banco o documentación que deseas consultar (Swagger UI o Scalar)</p>
          </div>
          <button type="button" class="ve-modal-close" aria-label="Cerrar" onclick="window.__closeApiModal()">&times;</button>
        </div>
        <div class="ve-modal-body">
          ${cardsHtml}
        </div>
        <div class="ve-modal-footer">
          <span>Vista actual: <strong>${currentView === 'swagger' ? 'Swagger UI (Mercantil)' : currentView === 'scalar' ? 'Scalar UI' : 'Portal Principal'}</strong></span>
          <div class="ve-modal-footer-links">
            <a href="/api/docs" class="ve-btn ve-btn-navy">Swagger Completo</a>
            <a href="/api/scalar" class="ve-btn ve-btn-orange">Scalar Completo</a>
            <a href="/api/openapi.json" target="_blank" class="ve-btn ve-btn-ghost">OpenAPI JSON</a>
          </div>
        </div>
      </div>
    </div>

    <script>
      window.__openApiModal = function () {
        var el = document.getElementById('ve-api-modal');
        if (el) el.classList.add('is-open');
      };
      window.__closeApiModal = function () {
        var el = document.getElementById('ve-api-modal');
        if (el) el.classList.remove('is-open');
      };
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') window.__closeApiModal();
      });
    </script>
  `;
}

export function renderHomePortalHtml(): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Venezuela Bank Mock API — Portal Principal</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      background: linear-gradient(135deg, #002647 0%, #003865 55%, #004B87 100%);
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      box-sizing: border-box;
    }
    .portal-hero {
      max-width: 680px;
      text-align: center;
    }
    .portal-logo {
      width: 64px;
      height: 64px;
      margin: 0 auto 18px;
      border-radius: 16px;
      background: #F37021;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32px;
      font-weight: 800;
      box-shadow: 0 10px 25px rgba(243, 112, 33, 0.35);
    }
    .portal-hero h1 {
      margin: 0 0 10px;
      font-size: 30px;
      font-weight: 800;
    }
    .portal-hero p {
      margin: 0 0 26px;
      font-size: 15px;
      color: #CBD5E1;
      line-height: 1.6;
    }
    .portal-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
    }
    .portal-cta {
      border: none;
      cursor: pointer;
      padding: 13px 22px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 700;
      text-decoration: none;
      color: #ffffff;
      background: #F37021;
      box-shadow: 0 6px 18px rgba(243, 112, 33, 0.35);
    }
    .portal-cta:hover {
      background: #D95B12;
    }
    .portal-secondary {
      padding: 13px 20px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      color: #ffffff;
      background: rgba(255, 255, 255, 0.12);
      border: 1px solid rgba(255, 255, 255, 0.25);
    }
    .portal-secondary:hover {
      background: rgba(255, 255, 255, 0.2);
    }
  </style>
</head>
<body>
  <main class="portal-hero">
    <div class="portal-logo">M</div>
    <h1>Venezuela Bank Mock API</h1>
    <p>
      Sandbox serverless para probar pagos móviles C2P y validación de saldos en
      <strong>Banco Mercantil (0105)</strong>, <strong>Banesco (0134)</strong> y
      <strong>Banco de Venezuela (0102)</strong>.
    </p>
    <div class="portal-actions">
      <button type="button" class="portal-cta" onclick="window.__openApiModal()">
        Elegir API en Modal
      </button>
      <a href="/api/docs" class="portal-secondary">Ir a Swagger UI</a>
      <a href="/api/scalar" class="portal-secondary">Ir a Scalar UI</a>
    </div>
  </main>
  ${renderApiSwitcherModal({
    currentView: 'home',
    openByDefault: true,
    showFloatingTrigger: false,
  })}
</body>
</html>`;
}
