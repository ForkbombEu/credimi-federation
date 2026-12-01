/**
 * The page chrome shared by every HTML page (DESIGN.md §8): Credimi Extras
 * strip, topbar, the page's hero band and sections, and the footer with its
 * ForkBomb attribution and closing Extras strip (DESIGN.md §13). Brand CSS
 * loads first, application CSS after it.
 */
import { html, type SafeHtml } from "./html.js";

export const REPOSITORY_URL = "https://github.com/ForkbombEu/credimi-federation";
const SPEC_URL = "https://openid.net/specs/openid-federation-1_0-final.html";
const CREDIMI_URL = "https://credimi.io";
const FORKBOMB_URL = "https://forkbomb.solutions/";

/** Credimi's class contract for JSON and code output (DESIGN.md §6). */
const CODE_OUTPUT_CLASSES =
  "shiki catppuccin-frappe p-4 w-full min-h-0 grow h-full overflow-auto code-display-scroller " +
  "scrollbar-on-dark text-sm transition-all max-h-[350px]";

export interface SiteInfo {
  readonly federationName: string;
  readonly entityId: string;
}

export type Section = "home" | "docs" | "inspect" | "admin";

/** One hero flow card: the page's input, its check or its output. */
export interface HeroFlowStep {
  /** A 24px Lucide icon from ./icons.ts. */
  readonly icon: SafeHtml;
  readonly title: string;
  /** Formats, protocols or standards, joined by ` · `. */
  readonly detail: string;
  /** Tints the icon tile and detail in that role's colours; lavender and indigo without. */
  readonly role?: "wallet" | "issuer" | "verifier" | "credential";
}

/** One column of the hero fact strip. */
export interface HeroFact {
  readonly term: string;
  readonly detail: SafeHtml | string;
}

export interface PageHero {
  readonly title: string;
  /** One or two `<p>` paragraphs. */
  readonly description?: SafeHtml;
  /** `btn-lg btn-on-primary`, then `btn-lg btn-outline-on-primary`. */
  readonly actions?: SafeHtml;
  /** Licence, version, last update; versions and dates take `.data`. */
  readonly meta?: SafeHtml;
  /** Landing pages only. */
  readonly flow?: readonly HeroFlowStep[];
  /** Landing pages only: two to four facts. */
  readonly facts?: readonly HeroFact[];
}

/** The indigo hero band every page opens with (DESIGN.md §8 Page chrome pattern). */
export function pageHero(hero: PageHero): SafeHtml {
  const intro = html`<header class="section-intro">
      <div class="section-intro-heading">
        <h1 class="section-intro-title" id="page-title">${hero.title}</h1>
      </div>
      ${
        hero.description === undefined
          ? ""
          : html`<div class="section-intro-description">${hero.description}</div>`
      }
    </header>
    ${hero.actions === undefined ? "" : html`<div class="action-row">${hero.actions}</div>`}
    ${hero.meta === undefined ? "" : html`<p class="hero-meta">${hero.meta}</p>`}`;
  const flow = hero.flow ?? [];
  const facts = hero.facts ?? [];
  return html`<section class="hero-band" aria-labelledby="page-title">
    <div class="container">
      ${
        flow.length === 0
          ? intro
          : html`<div class="hero-grid">
              <div>${intro}</div>
              <ol class="hero-flow" aria-label="How it works">
                ${flow.map(
                  (step) =>
                    html`<li
                      class="${step.role === undefined ? undefined : `hero-flow-${step.role}`}"
                    >
                      <span class="hero-flow-icon" aria-hidden="true">${step.icon}</span>
                      <div>
                        <p class="hero-flow-title">${step.title}</p>
                        <p class="hero-flow-detail">${step.detail}</p>
                      </div>
                    </li>`,
                )}
              </ol>
            </div>`
      }
      ${
        facts.length === 0
          ? ""
          : html`<dl class="hero-facts">
              ${facts.map(
                (fact) =>
                  html`<div>
                    <dt>${fact.term}</dt>
                    <dd>${fact.detail}</dd>
                  </div>`,
              )}
            </dl>`
      }
    </div>
  </section>`;
}

/** A section intro (DESIGN.md §8 Section intro pattern); the title has no colon. */
export interface SectionIntro {
  /** Section anchor; the title gets `<id>-title`. */
  readonly id: string;
  readonly title: string;
  /** One or two `<p>` paragraphs. */
  readonly description?: SafeHtml;
  /** A count chip or a "See all ↗" link at the end of the title row. */
  readonly aside?: SafeHtml;
}

/** A page section on the lavender wash, or on white, opened by an optional intro. */
export function pageSection(
  content: SafeHtml,
  options: { readonly intro?: SectionIntro; readonly white?: boolean } = {},
): SafeHtml {
  const { intro } = options;
  const sectionClass = options.white === true ? "page-section page-section-white" : "page-section";
  if (intro === undefined) {
    return html`<section class="${sectionClass}">
      <div class="container">${content}</div>
    </section>`;
  }
  const titleId = `${intro.id}-title`;
  return html`<section class="${sectionClass}" id="${intro.id}" aria-labelledby="${titleId}">
    <div class="container">
      <header class="section-intro">
        <div class="section-intro-heading">
          <h2 class="section-intro-title" id="${titleId}">${intro.title}</h2>
          ${intro.aside}
        </div>
        ${
          intro.description === undefined
            ? ""
            : html`<div class="section-intro-description">${intro.description}</div>`
        }
      </header>
      ${content}
    </div>
  </section>`;
}

export function countChip(count: number): SafeHtml {
  return html`<span class="count-chip">${count}</span>`;
}

/** JSON or other code output, focusable so keyboard users can scroll it. */
export function codeOutput(text: string, label: string, codeClass?: string): SafeHtml {
  return html`<pre class="${CODE_OUTPUT_CLASSES}" tabindex="0" aria-label="${label}"><code
      class="${codeClass}"
      >${text}</code
    ></pre>`;
}

/** The shared page shell. */
export function layout(
  site: SiteInfo,
  page: { title: string; section: Section; body: SafeHtml; head?: SafeHtml },
): string {
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${page.title} · ${site.federationName}</title>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="stylesheet" href="/assets/brand/style.css" />
        <link rel="stylesheet" href="/assets/app.css" />
        ${page.head}
        <script src="/assets/app.js" defer></script>
      </head>
      <body>
        ${extrasTopStrip()}
        <header class="topbar">
          <div class="topbar-inner">
            <a class="topbar-brand" href="/">
              <img
                class="topbar-logo"
                src="/assets/brand/logos/credimi_logo.svg"
                alt="Credimi"
                width="32"
                height="32"
              />
              <span class="topbar-project-title">${site.federationName}</span>
            </a>
            <nav aria-label="Main">
              <ul class="topbar-nav">
                ${navLink("/", "Home", page.section === "home")}
                ${navLink("/docs", "API docs", page.section === "docs")}
                <li><a href="/openapi.yaml">OpenAPI</a></li>
                <li><a href="${REPOSITORY_URL}" rel="noopener" target="_blank">Repository</a></li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main">${page.body}</main>
        ${footer()}
      </body>
    </html>`.value;
}

function navLink(href: string, label: string, active: boolean): SafeHtml {
  return active
    ? html`<li><a class="nav-active" href="${href}" aria-current="page">${label}</a></li>`
    : html`<li><a href="${href}">${label}</a></li>`;
}

function extrasTopStrip(): SafeHtml {
  return html`<div class="credimi-extras-bar">
    <div class="credimi-extras-bar-inner">
      <img
        class="credimi-extras-mark"
        src="/assets/brand/logos/credimi_logo.svg"
        alt=""
        aria-hidden="true"
        width="16"
        height="16"
      />
      This app is part of <strong>Credimi Extras</strong>. Automate all your EUDI testing with
      <a href="${CREDIMI_URL}" target="_blank" rel="noopener"><strong>Credimi</strong></a>
    </div>
  </div>`;
}

function footer(): SafeHtml {
  return html`<footer class="footer">
    <div class="footer-inner">
      <div class="footer-content">
        <div class="footer-brand">
          <img
            class="footer-mark"
            src="/assets/brand/logos/credimi_logo_negative.svg"
            alt="Credimi"
            width="40"
            height="40"
          />
          <p>
            An OpenID Federation 1.0 Trust Anchor for Credimi development and interoperability
            testing.
          </p>
        </div>
        <div class="footer-links">
          <div class="footer-col">
            <h5>Federation</h5>
            <a href="/.well-known/openid-federation">Entity Configuration</a>
            <a href="/federation_list">Subordinate listing</a>
          </div>
          <div class="footer-col">
            <h5>Project</h5>
            <a href="/docs">API docs</a>
            <a href="/openapi.yaml">OpenAPI</a>
            <a href="${REPOSITORY_URL}" target="_blank" rel="noopener">Repository</a>
          </div>
          <div class="footer-col">
            <h5>Specification</h5>
            <a href="${SPEC_URL}" target="_blank" rel="noopener">OpenID Federation 1.0</a>
          </div>
        </div>
      </div>
    </div>
    <div class="footer-sub-bar">
      Proudly developed by
      <a href="${FORKBOMB_URL}" target="_blank" rel="noopener">ForkBomb BV</a>
    </div>
    <div class="credimi-extras-bar-footer">
      <div class="credimi-extras-bar-inner">
        This app is part of <strong>Credimi Extras</strong>. Automate all your EUDI testing with
        <a class="credimi-extras-wordmark-link" href="${CREDIMI_URL}" target="_blank" rel="noopener"
          ><img
            class="credimi-extras-wordmark"
            src="/assets/brand/logos/credimi_logo-transp_white.svg"
            alt="Credimi"
        /></a>
      </div>
    </div>
  </footer>`;
}
