/**
 * Admin pages. Same shell as the public site, plus an admin bar with the
 * sign-out form. Every form carries the session's CSRF token; there is no
 * page script, so destructive actions get their own confirmation page.
 */
import type { KeyCheckReport } from "../keycheck.js";
import type { RegistryMember } from "../registry.js";
import { registryFileName, type Subordinate } from "../subordinates.js";
import { html, type SafeHtml } from "./html.js";
import { ICON_CHECK_CHECK, ICON_TRIANGLE_ALERT } from "./icons.js";
import { layout, pageHero, pageSection, REPOSITORY_URL, type SiteInfo } from "./layout.js";
import { entityTypeList, keyIdList } from "./pages.js";

/** What the add/edit form shows; the raw text the operator typed or the stored entry. */
export interface EntryFormValues {
  readonly entityId: string;
  readonly entityTypes: string;
  readonly enabled: boolean;
  readonly jwks: string;
  readonly metadataPolicy: string;
  readonly constraints: string;
}

export type Notice = "added" | "updated" | "enabled" | "disabled" | "deleted";

const NOTICE_TEXT: Readonly<Record<Notice, string>> = {
  added: "Added",
  updated: "Saved",
  enabled: "Enabled",
  disabled: "Disabled",
  deleted: "Deleted",
};

export function isNotice(value: unknown): value is Notice {
  return typeof value === "string" && Object.hasOwn(NOTICE_TEXT, value);
}

export function adminUrl(path: "edit" | "delete" | "check", subject: string): string {
  return `/admin/${path}?sub=${encodeURIComponent(subject)}`;
}

export function loginPage(site: SiteInfo, error?: string): string {
  const hero = pageHero({
    title: "Sign in",
    description: html`<p>The admin area changes which entities this Trust Anchor vouches for.</p>`,
  });
  const form = pageSection(
    html`${error === undefined ? "" : errorAlert("Sign-in failed", [error])}
      <form class="admin-form login-form" method="post" action="/admin/login">
        <div class="form-field">
          <label class="subsection-heading" for="password">Admin password</label>
          <input
            type="password"
            id="password"
            name="password"
            autocomplete="current-password"
            required
            autofocus
          />
        </div>
        <div class="action-row">
          <button class="btn btn-primary btn-lg" type="submit">Sign in</button>
        </div>
      </form>`,
  );
  return layout(site, {
    title: "Sign in",
    section: "admin",
    body: html`${hero}${form}`,
    head: noIndex(),
  });
}

export interface DashboardModel {
  readonly members: readonly RegistryMember[];
  readonly csrfToken: string;
  readonly notice?: { readonly kind: Notice; readonly subject: string };
}

export function dashboardPage(site: SiteInfo, model: DashboardModel): string {
  const served = model.members.filter((member) => !member.overridden);
  const enabled = served.filter((member) => member.subordinate.enabled).length;
  const fromGitHub = served.filter((member) => member.source === "github").length;
  const hero = pageHero({
    title: "Subordinate registry",
    description: html`<p>
        ${enabled} enabled of ${served.length} registered, ${fromGitHub} from the GitHub registry.
      </p>
      <p>
        Changes to local entries are validated, saved and served immediately; no restart is needed.
        GitHub entries change only through pull requests and win over a local entry with the same
        Entity Identifier.
      </p>`,
    actions: html`<a class="btn btn-lg btn-on-primary" href="/admin/new">Add subordinate</a>`,
  });
  const registry = pageSection(
    model.members.length === 0
      ? html`<div class="empty-state">
          <p><strong>No subordinate entities are registered yet.</strong></p>
          <p>Add one with its Entity Identifier and the public keys its operator sent you.</p>
        </div>`
      : html`<div class="test-table-wrap">
          <table class="test-table stack-table">
            <thead>
              <tr>
                <th scope="col">Entity Identifier</th>
                <th scope="col">Source</th>
                <th scope="col">Entity types</th>
                <th scope="col">Status</th>
                <th scope="col">Key IDs</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${model.members.map((member) => dashboardRow(member, model.csrfToken))}
            </tbody>
          </table>
        </div>`,
  );
  const notice =
    model.notice === undefined ? "" : noticeAlert(model.notice.kind, model.notice.subject);
  return adminLayout(
    site,
    "Subordinate registry",
    model.csrfToken,
    html`${hero}${registry}${notice}`,
  );
}

function dashboardRow(member: RegistryMember, csrfToken: string): SafeHtml {
  const { subordinate } = member;
  const fileUrl = `${REPOSITORY_URL}/blob/main/registry/${registryFileName(subordinate.entityId)}`;
  return html`<tr>
    <td data-label="Entity Identifier">
      <span class="data entity-ref">${subordinate.entityId}</span>
    </td>
    <td data-label="Source">
      ${
        member.source === "github"
          ? html`<a href="${fileUrl}" target="_blank" rel="noopener">GitHub</a>`
          : "Local"
      }
    </td>
    <td data-label="Entity types">${entityTypeList(subordinate.entityTypes)}</td>
    <td data-label="Status">
      ${
        subordinate.enabled
          ? html`<span class="status-chip status-verifier">Enabled</span>`
          : html`<span class="badge badge-neutral">Disabled</span>`
      }
      ${
        member.overridden
          ? html`<span class="badge badge-neutral">Overridden by GitHub, not served</span>`
          : ""
      }
    </td>
    <td data-label="Key IDs">${keyIdList(subordinate)}</td>
    <td data-label="Actions">
      <div class="row-actions">
        ${
          member.source === "github"
            ? html`<a
                  class="btn btn-outline btn-sm"
                  href="${adminUrl("check", subordinate.entityId)}"
                  >Check live keys</a
                >
                <span class="text-muted">Change by pull request</span>`
            : html`<a
                  class="btn btn-outline btn-sm"
                  href="${adminUrl("edit", subordinate.entityId)}"
                  >Edit</a
                >
                <a class="btn btn-outline btn-sm" href="${adminUrl("check", subordinate.entityId)}"
                  >Check live keys</a
                >
                <form method="post" action="/admin/status">
                  ${csrfField(csrfToken)}
                  <input type="hidden" name="sub" value="${subordinate.entityId}" />
                  <input
                    type="hidden"
                    name="enabled"
                    value="${subordinate.enabled ? "false" : "true"}"
                  />
                  <button class="btn btn-outline btn-sm" type="submit">
                    ${subordinate.enabled ? "Disable" : "Enable"}
                  </button>
                </form>
                <a class="btn btn-ghost btn-sm" href="${adminUrl("delete", subordinate.entityId)}"
                  >Delete</a
                >`
        }
      </div>
    </td>
  </tr>`;
}

export interface EntryFormModel {
  /** Undefined when adding; the stored Entity Identifier when editing. */
  readonly original?: string;
  readonly values: EntryFormValues;
  readonly issues: readonly string[];
  readonly csrfToken: string;
}

export function entryFormPage(site: SiteInfo, model: EntryFormModel): string {
  const editing = model.original !== undefined;
  const title = editing ? "Edit subordinate" : "Add subordinate";
  const action = model.original === undefined ? "/admin/new" : adminUrl("edit", model.original);
  const { values } = model;
  const hero = pageHero({
    title,
    description:
      model.original === undefined
        ? html`<p>Pin the public federation keys of an entity this Trust Anchor vouches for.</p>`
        : html`<p><span class="data">${model.original}</span></p>`,
  });
  const form = pageSection(
    html`${
        model.issues.length === 0
          ? ""
          : errorAlert("Nothing was saved. Fix these problems and save again.", model.issues)
      }
      <form class="admin-form" method="post" action="${action}">
        ${csrfField(model.csrfToken)}
        <div class="form-field">
          <label class="subsection-heading" for="entity_id">Entity Identifier</label>
          <input
            type="text"
            id="entity_id"
            name="entity_id"
            value="${values.entityId}"
            required
            autocomplete="off"
            spellcheck="false"
            aria-describedby="entity_id-hint"
          />
          <p class="field-hint" id="entity_id-hint">
            An <code>https</code> URL without query or fragment, for example
            <code>https://issuer.example.org</code>.
          </p>
        </div>
        <div class="form-field">
          <label class="subsection-heading" for="entity_types">Entity types</label>
          <input
            type="text"
            id="entity_types"
            name="entity_types"
            value="${values.entityTypes}"
            autocomplete="off"
            spellcheck="false"
            aria-describedby="entity_types-hint"
          />
          <p class="field-hint" id="entity_types-hint">
            Separated by spaces or commas, for example <code>openid_credential_issuer</code>,
            <code>openid_credential_verifier</code>, <code>openid_wallet_provider</code>. Used for
            listing and display only.
          </p>
        </div>
        <div class="form-field">
          <label class="subsection-heading" for="jwks">Public federation keys (JWK Set)</label>
          <textarea
            class="code-input"
            id="jwks"
            name="jwks"
            rows="12"
            required
            spellcheck="false"
            aria-describedby="jwks-hint"
          >
${values.jwks}</textarea>
          <p class="field-hint" id="jwks-hint">
            Paste the keys the subordinate's operator sent you over a trusted channel: a JWK Set
            <code>{"keys": [...]}</code>, an array of JWKs or one JWK, each with a <code>kid</code>.
            Never copy them from the subordinate's Entity Configuration; use
            <em>Check live keys</em> afterwards to compare.
          </p>
        </div>
        <div class="form-field">
          <label class="subsection-heading" for="metadata_policy">Metadata policy (optional)</label>
          <textarea
            class="code-input"
            id="metadata_policy"
            name="metadata_policy"
            rows="4"
            spellcheck="false"
            aria-describedby="metadata_policy-hint"
          >
${values.metadataPolicy}</textarea>
          <p class="field-hint" id="metadata_policy-hint">
            A JSON object of OpenID Federation 1.0 §6.1 operators, or empty.
          </p>
        </div>
        <div class="form-field">
          <label class="subsection-heading" for="constraints">Constraints (optional)</label>
          <textarea
            class="code-input"
            id="constraints"
            name="constraints"
            rows="3"
            spellcheck="false"
            aria-describedby="constraints-hint"
          >
${values.constraints}</textarea>
          <p class="field-hint" id="constraints-hint">
            A JSON object with <code>max_path_length</code>, <code>naming_constraints</code> or
            <code>allowed_entity_types</code>, or empty.
          </p>
        </div>
        <label class="switch">
          <input
            type="checkbox"
            role="switch"
            name="enabled"
            value="on"
            ${values.enabled ? html`checked` : ""}
          />
          <span class="switch-track" aria-hidden="true"></span>
          <span
            >Enabled: publish a Subordinate Statement and list this entity. Enable only after
            <em>Check live keys</em> confirms the pinned keys.</span
          >
        </label>
        <div class="action-row">
          <button class="btn btn-primary btn-lg" type="submit">
            ${editing ? "Save changes" : "Add subordinate"}
          </button>
          <a class="btn btn-outline btn-lg" href="/admin">Cancel</a>
        </div>
      </form>`,
  );
  return adminLayout(site, title, model.csrfToken, html`${hero}${form}`);
}

export function deletePage(site: SiteInfo, subordinate: Subordinate, csrfToken: string): string {
  const hero = pageHero({
    title: "Delete subordinate",
    description: html`<p><span class="data">${subordinate.entityId}</span></p>
      <p>
        The Trust Anchor stops publishing a Subordinate Statement for this entity at once, and its
        pinned keys are removed from the registry. To stop vouching for it while keeping the entry,
        disable it instead.
      </p>`,
  });
  const confirm = pageSection(
    html`<form
      class="action-row"
      method="post"
      action="${adminUrl("delete", subordinate.entityId)}"
    >
      ${csrfField(csrfToken)}
      <button class="btn btn-destructive btn-lg" type="submit">Delete subordinate</button>
      <a class="btn btn-outline btn-lg" href="/admin">Cancel</a>
    </form>`,
  );
  return adminLayout(site, "Delete subordinate", csrfToken, html`${hero}${confirm}`);
}

export function keyCheckPage(
  site: SiteInfo,
  subordinate: Subordinate,
  report: KeyCheckReport,
  csrfToken: string,
): string {
  const passed = report.checks.every((check) => check.ok);
  const hero = pageHero({
    title: "Check live keys",
    description: html`<p><span class="data">${subordinate.entityId}</span></p>
      <p>
        Fetched <span class="data">${report.url}</span> just now and compared it with the keys
        pinned in the registry. Nothing was changed. ${passed ? "All checks passed." : ""}
      </p>`,
    actions: html`<a
        class="btn btn-lg btn-on-primary"
        href="${adminUrl("check", subordinate.entityId)}"
        >Check again</a
      >
      <a class="btn btn-lg btn-outline-on-primary" href="${adminUrl("edit", subordinate.entityId)}"
        >Edit subordinate</a
      >`,
  });
  const results = pageSection(
    html`<div class="test-table-wrap">
      <table class="test-table stack-table">
        <thead>
          <tr>
            <th scope="col">Check</th>
            <th scope="col">Result</th>
            <th scope="col">Detail</th>
          </tr>
        </thead>
        <tbody>
          ${report.checks.map(
            (check) =>
              html`<tr>
                <td data-label="Check">${check.label}</td>
                <td data-label="Result">
                  ${
                    check.ok
                      ? html`<span class="status-chip status-verifier">Pass</span>`
                      : html`<span class="status-chip status-fail">Fail</span>`
                  }
                </td>
                <td data-label="Detail">${check.detail}</td>
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`,
  );
  return adminLayout(site, "Check live keys", csrfToken, html`${hero}${results}`);
}

/** Error page for an admin request; shown with the sign-out bar when signed in. */
export function adminMessagePage(
  site: SiteInfo,
  title: string,
  message: string,
  csrfToken?: string,
): string {
  const body = html`${pageHero({ title })}${pageSection(
    html`<p>${message}</p>
      <div class="action-row page-actions">
        <a class="btn btn-lg btn-primary" href="/admin">Back to the registry</a>
      </div>`,
  )}`;
  return csrfToken === undefined
    ? layout(site, { title, section: "admin", body, head: noIndex() })
    : adminLayout(site, title, csrfToken, body);
}

function adminLayout(site: SiteInfo, title: string, csrfToken: string, body: SafeHtml): string {
  const withBar = html`
    <div class="admin-bar">
      <div class="admin-bar-inner">
        <a class="admin-bar-title" href="/admin">Admin · Subordinate registry</a>
        <form method="post" action="/admin/logout">
          ${csrfField(csrfToken)}
          <button class="btn btn-ghost btn-sm" type="submit">Sign out</button>
        </form>
      </div>
    </div>
    ${body}
  `;
  return layout(site, { title, section: "admin", body: withBar, head: noIndex() });
}

function csrfField(token: string): SafeHtml {
  return html`<input type="hidden" name="csrf" value="${token}" />`;
}

function noIndex(): SafeHtml {
  return html`<meta name="robots" content="noindex, nofollow" />`;
}

/**
 * Feedback to an action: a floating alert (DESIGN.md §11 Alerts). Dismiss is a
 * link to the plain dashboard, so it works without a page script.
 */
function noticeAlert(kind: Notice, subject: string): SafeHtml {
  const live =
    kind === "deleted"
      ? "It is no longer served."
      : kind === "disabled"
        ? "Its Subordinate Statement is no longer served."
        : "The change is live.";
  return html`<div class="alert alert-success alert-floating" role="status">
    ${ICON_CHECK_CHECK}
    <div>
      <p class="alert-title">${NOTICE_TEXT[kind]} <span class="data">${subject}</span></p>
      <p class="alert-body">${live}</p>
    </div>
    <a class="btn btn-sm btn-ghost" href="/admin">Dismiss</a>
  </div>`;
}

function errorAlert(title: string, issues: readonly string[]): SafeHtml {
  return html`<div class="alert alert-destructive" role="alert">
    ${ICON_TRIANGLE_ALERT}
    <div>
      <p class="alert-title">${title}</p>
      <ul class="issue-list">
        ${issues.map((issue) => html`<li>${issue}</li>`)}
      </ul>
    </div>
  </div>`;
}
