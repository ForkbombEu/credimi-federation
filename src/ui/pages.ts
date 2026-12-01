/**
 * Server-rendered, read-only pages. Each opens with the hero band and follows
 * with page sections (DESIGN.md §8); the shell is in ./layout.ts.
 */
import type { FederationEndpoints } from "../federation.js";
import type { Subordinate } from "../subordinates.js";
import { html, type SafeHtml } from "./html.js";
import { ICON_INFO, ICON_KEY_ROUND, ICON_LIST_CHECKS, ICON_SHIELD_CHECK } from "./icons.js";
import {
  codeOutput,
  countChip,
  layout,
  pageHero,
  pageSection,
  REPOSITORY_URL,
  type SiteInfo,
} from "./layout.js";

/** Pinned Stoplight Elements build for /docs. */
export const STOPLIGHT_ELEMENTS_VERSION = "9.0.29";
const STOPLIGHT_BASE = `https://unpkg.com/@stoplight/elements@${STOPLIGHT_ELEMENTS_VERSION}`;
export const DOCS_SCRIPT_URL = `${STOPLIGHT_BASE}/web-components.min.js`;
export const DOCS_STYLE_URL = `${STOPLIGHT_BASE}/styles.min.css`;

export interface SigningKeySummary {
  readonly kid: string;
  readonly kty: string;
  readonly crv: string | undefined;
  readonly alg: string | undefined;
}

export interface HomeModel extends SiteInfo {
  readonly endpoints: FederationEndpoints;
  readonly signingKeys: readonly SigningKeySummary[];
  readonly entityConfiguration: { readonly issuedAt: number; readonly expiresAt: number };
  readonly subordinates: readonly Subordinate[];
}

export interface InspectModel extends SiteInfo {
  readonly title: string;
  readonly subject: string;
  readonly rawUrl: string;
  readonly downloadName: string;
  readonly jwt: string;
  readonly header: unknown;
  readonly payload: unknown;
}

export function inspectUrl(subject?: string): string {
  return subject === undefined ? "/inspect" : `/inspect?sub=${encodeURIComponent(subject)}`;
}

export function fetchPath(subject: string): string {
  return `/federation_fetch?sub=${encodeURIComponent(subject)}`;
}

export function homePage(model: HomeModel): string {
  const enabled = model.subordinates.filter((entry) => entry.enabled);
  const algorithms = [...new Set(model.signingKeys.map((key) => key.alg ?? key.kty))].join(", ");
  const hero = pageHero({
    title: model.federationName,
    description: html`<p>
      This Trust Anchor publishes its own signed Entity Configuration and signed Subordinate
      Statements about the issuers, verifiers and other entities registered beneath it, so a wallet
      or relying party can assemble and verify a Trust Chain that ends here.
    </p>`,
    actions: html`<a
        class="btn btn-lg btn-on-primary"
        href="/.well-known/openid-federation"
        download="entity-configuration.jwt"
        >Download Entity Configuration</a
      >
      <a class="btn btn-lg btn-outline-on-primary" href="${inspectUrl()}"
        >Inspect Entity Configuration</a
      >`,
    meta: html`Open source · Apache-2.0 · Entity Configuration issued
      <span class="data">${formatDateTime(model.entityConfiguration.issuedAt)}</span>`,
    flow: [
      {
        icon: ICON_LIST_CHECKS,
        title: "Registered entities",
        detail: "Entity Identifier · pinned JWK Set",
      },
      {
        icon: ICON_KEY_ROUND,
        title: "Signed statements",
        detail: `${algorithms} · entity-statement+jwt`,
      },
      {
        icon: ICON_SHIELD_CHECK,
        title: "Verifiable Trust Chain",
        detail: "OpenID Federation 1.0 · Trust Anchor",
      },
    ],
    facts: [
      { term: "Specification", detail: "OpenID Federation 1.0" },
      { term: "Entity Identifier", detail: html`<span class="data">${model.entityId}</span>` },
      {
        term: "Subordinates",
        detail: `${String(enabled.length)} enabled of ${String(model.subordinates.length)} registered`,
      },
      {
        term: "Valid until",
        detail: html`<span class="data"
          >${formatDateTime(model.entityConfiguration.expiresAt)}</span
        >`,
      },
    ],
  });

  const status = pageSection(
    html`${testFederationNotice()}
      <div class="card">
        <header class="panel-head">
          <h3 class="subsection-heading">Entity Configuration</h3>
          <span class="status-chip status-verifier">Operational</span>
        </header>
        <dl class="dl">
          <dt>Entity Identifier</dt>
          <dd><span class="data entity-ref">${model.entityId}</span></dd>
          <dt>Issued</dt>
          <dd>
            <time class="data">${formatDateTime(model.entityConfiguration.issuedAt)}</time>
          </dd>
          <dt>Valid until</dt>
          <dd>
            <time class="data">${formatDateTime(model.entityConfiguration.expiresAt)}</time>
          </dd>
        </dl>
      </div>`,
    {
      intro: {
        id: "status",
        title: "Trust Anchor status",
        description: html`<p>
          The self-signed Entity Configuration this page was rendered from, as served at
          <span class="data">/.well-known/openid-federation</span>.
        </p>`,
      },
    },
  );

  const endpoints = pageSection(
    html`<div class="test-table-wrap">
      <table class="test-table stack-table">
        <thead>
          <tr>
            <th scope="col">Endpoint</th>
            <th scope="col">URL</th>
            <th scope="col">Response</th>
          </tr>
        </thead>
        <tbody>
          ${endpointRow(
            "Entity Configuration",
            model.endpoints.entityConfiguration,
            "application/entity-statement+jwt",
          )}
          ${endpointRow(
            "Fetch (federation_fetch_endpoint)",
            model.endpoints.fetch,
            "application/entity-statement+jwt",
          )}
          ${endpointRow(
            "Subordinate listing (federation_list_endpoint)",
            model.endpoints.list,
            "application/json",
          )}
        </tbody>
      </table>
    </div>`,
    {
      intro: {
        id: "endpoints",
        title: "Federation endpoints",
        aside: html`<a class="see-all" href="/docs">API docs <span aria-hidden="true">↗</span></a>`,
        description: html`<p>Every URL is derived from the configured Entity Identifier.</p>`,
      },
    },
  );

  const keys = pageSection(
    html`<div class="test-table-wrap">
      <table class="test-table stack-table">
        <thead>
          <tr>
            <th scope="col">Key ID (kid)</th>
            <th scope="col">Algorithm</th>
            <th scope="col">Key type</th>
          </tr>
        </thead>
        <tbody>
          ${model.signingKeys.map(
            (key) =>
              html`<tr>
                <td data-label="Key ID"><span class="data kid">${key.kid}</span></td>
                <td data-label="Algorithm"><span class="data">${key.alg ?? "—"}</span></td>
                <td data-label="Key type">
                  <span class="data"
                    >${key.crv === undefined ? key.kty : `${key.kty} ${key.crv}`}</span
                  >
                </td>
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`,
    {
      intro: {
        id: "keys",
        title: "Federation signing keys",
        aside: countChip(model.signingKeys.length),
        description: html`<p>
          Only public keys are published. Relying parties must not trust these keys merely because
          this page shows them: obtain the Trust Anchor's JWK Set from the federation operator over
          a separate trusted channel and compare the key IDs.
        </p>`,
      },
    },
  );

  const subordinates = pageSection(
    model.subordinates.length === 0
      ? html`<div class="empty-state">
          <p><strong>No subordinate entities are registered yet.</strong></p>
          <p>
            Entities join by giving the federation operator their Entity Identifier and public
            federation keys. See the
            <a href="${REPOSITORY_URL}#registering-a-subordinate">registration guide</a>.
          </p>
        </div>`
      : html`<div class="test-table-wrap">
          <table class="test-table stack-table">
            <thead>
              <tr>
                <th scope="col">Entity Identifier</th>
                <th scope="col">Entity types</th>
                <th scope="col">Status</th>
                <th scope="col">Key IDs</th>
                <th scope="col">Subordinate Statement</th>
              </tr>
            </thead>
            <tbody>
              ${model.subordinates.map(subordinateRow)}
            </tbody>
          </table>
        </div>`,
    {
      intro: {
        id: "subordinates",
        title: "Subordinate entities",
        aside: countChip(model.subordinates.length),
        description: html`<p>
          Enabled entities are listed by the
          <a href="/federation_list">subordinate listing</a> and get a signed Subordinate Statement;
          disabled ones are shown here only.
        </p>`,
      },
    },
  );

  return layout(model, {
    title: "Trust Anchor",
    section: "home",
    body: html`${hero}${status}${endpoints}${keys}${subordinates}`,
  });
}

export function inspectPage(model: InspectModel): string {
  const hero = pageHero({
    title: model.title,
    description: html`<p><span class="data">${model.subject}</span></p>
      <p>
        Decoded for reading only. Verify the signature yourself with the Trust Anchor's public keys
        before relying on any claim.
      </p>`,
    actions: html`<a
        class="btn btn-lg btn-on-primary"
        href="${model.rawUrl}"
        download="${model.downloadName}"
        >Download JWT</a
      >
      <a class="btn btn-lg btn-outline-on-primary" href="${model.rawUrl}">Open raw response</a>`,
  });
  const decoded = pageSection(
    html`<div class="output-groups">
      <div class="output-group">
        <h3 class="subsection-heading" id="payload-title">Claims</h3>
        ${codeOutput(JSON.stringify(model.payload, null, 2), "Claims")}
      </div>
      <div class="output-group">
        <h3 class="subsection-heading" id="header-title">JOSE header</h3>
        ${codeOutput(JSON.stringify(model.header, null, 2), "JOSE header")}
      </div>
      <div class="output-group">
        <h3 class="subsection-heading" id="jwt-title">Compact JWT</h3>
        ${codeOutput(model.jwt, "Compact JWT", "jwt")}
      </div>
    </div>`,
    {
      intro: {
        id: "decoded",
        title: "Decoded statement",
        description: html`<p>The claims and the JOSE header, then the token exactly as served.</p>`,
      },
    },
  );
  return layout(model, {
    title: model.title,
    section: "inspect",
    body: html`${hero}${decoded}`,
  });
}

export function notFoundPage(site: SiteInfo, message: string): string {
  const hero = pageHero({ title: "Nothing to inspect here" });
  const detail = pageSection(
    html`<p>${message}</p>
      <div class="action-row page-actions">
        <a class="btn btn-lg btn-primary" href="/">Back to the Trust Anchor</a>
      </div>`,
  );
  return layout(site, { title: "Not found", section: "inspect", body: html`${hero}${detail}` });
}

export function docsPage(site: SiteInfo): string {
  const hero = pageHero({
    title: "API docs",
    description: html`<p>
      The public federation and operations API, rendered from its OpenAPI 3.1 description. Every
      endpoint is a read-only <span class="data">GET</span>.
    </p>`,
    actions: html`<a class="btn btn-lg btn-on-primary" href="/openapi.yaml">OpenAPI YAML</a>
      <a class="btn btn-lg btn-outline-on-primary" href="/openapi.json">OpenAPI JSON</a>`,
  });
  const reference = html`<section class="page-section page-section-white api-docs">
    <div class="container">
      <elements-api
        apiDescriptionUrl="/openapi.yaml"
        router="hash"
        layout="sidebar"
        tryItCredentialsPolicy="same-origin"
      ></elements-api>
    </div>
  </section>`;
  return layout(site, {
    title: "API docs",
    section: "docs",
    body: html`${hero}${reference}`,
    head: html`<link rel="stylesheet" href="${DOCS_STYLE_URL}" />
      <script src="${DOCS_SCRIPT_URL}" defer></script>`,
  });
}

/** One line: the brand's `.alert-body` keeps white space (`pre-wrap`). */
const TEST_FEDERATION_NOTICE =
  "This Trust Anchor is operated by Credimi for development and interoperability testing. " +
  "It is not an officially recognized EUDI Wallet or IT-Wallet Trust Anchor, is not listed " +
  "in any EU or national trusted list, and membership here confers no accreditation or " +
  "certification.";

function testFederationNotice(): SafeHtml {
  return html`<aside class="alert alert-info" role="note" aria-labelledby="notice-title">
    ${ICON_INFO}
    <div>
      <p class="alert-title" id="notice-title">A Credimi-operated test federation</p>
      <p class="alert-body">${TEST_FEDERATION_NOTICE}</p>
    </div>
  </aside>`;
}

function endpointRow(label: string, url: string, mediaType: string): SafeHtml {
  return html`<tr>
    <td data-label="Endpoint">${label}</td>
    <td data-label="URL"><span class="data endpoint-url">${url}</span></td>
    <td data-label="Response"><span class="data">${mediaType}</span></td>
  </tr>`;
}

/** Entity types as data, one per line; a dash when there are none. */
export function entityTypeList(entityTypes: readonly string[]): SafeHtml {
  return entityTypes.length === 0
    ? html`<span class="text-muted">—</span>`
    : html`${entityTypes.map((type) => html`<span class="data entity-type">${type}</span>`)}`;
}

/** Key IDs as data, one per line. */
export function keyIdList(subordinate: Subordinate): SafeHtml {
  return html`${subordinate.jwks.keys.map((key) => html`<span class="data kid">${key.kid}</span>`)}`;
}

function subordinateRow(subordinate: Subordinate): SafeHtml {
  const statementLinks = subordinate.enabled
    ? html`<div class="row-actions">
        <a class="btn btn-outline btn-sm" href="${inspectUrl(subordinate.entityId)}">Inspect</a>
        <a
          class="btn btn-outline btn-sm"
          href="${fetchPath(subordinate.entityId)}"
          download="${downloadName(subordinate.entityId)}"
          >Download</a
        >
      </div>`
    : html`<span class="text-muted">Not published</span>`;
  return html`<tr>
    <td data-label="Entity Identifier">
      <span class="data entity-ref">${subordinate.entityId}</span>
    </td>
    <td data-label="Entity types">${entityTypeList(subordinate.entityTypes)}</td>
    <td data-label="Status">
      ${
        subordinate.enabled
          ? html`<span class="status-chip status-verifier">Enabled</span>`
          : html`<span class="badge badge-neutral">Disabled</span>`
      }
    </td>
    <td data-label="Key IDs">${keyIdList(subordinate)}</td>
    <td data-label="Statement">${statementLinks}</td>
  </tr>`;
}

export function downloadName(entityId: string): string {
  const slug = entityId
    .replace(/^https:\/\//, "")
    .replace(/[^A-Za-z0-9.-]+/g, "_")
    .replace(/_+$/, "");
  return `${slug}.subordinate-statement.jwt`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** DESIGN.md §3 date + time format (`DD MMM YYYY, HH:mm`, 24h), in UTC. */
export function formatDateTime(epochSeconds: number): string {
  const date = new Date(epochSeconds * 1000);
  const pad = (value: number): string => String(value).padStart(2, "0");
  return (
    `${pad(date.getUTCDate())} ${MONTHS[date.getUTCMonth()] ?? ""} ${String(date.getUTCFullYear())}, ` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`
  );
}
