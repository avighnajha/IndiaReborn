import { departmentIcon } from "./department-icons.js";
import { departmentBadge } from "./department-presentation.js";
import { Fiscal } from "./fiscal.js";
import "./field-trials-view.css";

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeText = (value) => String(value).replace(/[&<>"']/g, (character) => entities[character]);
const trialsStatus = { preparing: "In trials", paused: "Paused", operating: "In use" };

function siteButton({ hex, name }, icon) {
  const title = escapeText(name);
  return `<button type="button" class="field-trials-site" data-field-trial-site="${escapeText(hex)}" aria-label="Locate ${title} on map">
    ${departmentIcon(icon)}<span>${title}</span><span aria-hidden="true">↗</span>
  </button>`;
}

function trialFields(fields) {
  return fields.length ? `<ul class="field-trials-sites" aria-label="Trial fields">${fields.map((field) =>
    `<li>${siteButton(field, "extension")}</li>`).join("")}</ul>` : "";
}

function weatherBand(id, weather) {
  return `<div class="field-trials-landscape" data-trial-weather="${escapeText(id)}"><span>${escapeText(weather)}</span></div>`;
}

function trialOption({ id, title, weather, fields, reason, foodPerField, seasons, matches }, commonReason) {
  const type = escapeText(id);
  const description = commonReason ? "field-trial-common-reason" : reason ? `field-trial-${type}-reason` : "";
  return `<article class="field-trials-option" data-trial-option="${type}">
    ${weatherBand(id, weather)}
    <div class="field-trials-option-body">
      <h3>${escapeText(title)}</h3>
      ${fields.length ? `<dl class="field-trials-figures"><div><dt>Food in matching weather</dt><dd>+${foodPerField * fields.length}</dd></div>
        <div><dt>Trial fields</dt><dd>${fields.length}</dd></div></dl>` : ""}
      ${seasons ? `<p class="field-trials-frequency">${matches} matching ${matches === 1 ? "monsoon" : "monsoons"} in the last ${seasons} years</p>` : ""}
      ${trialFields(fields)}
      ${reason && !commonReason ? `<p class="field-trials-reason" id="field-trial-${type}-reason">${escapeText(reason)}</p>` : ""}
      <button type="button" class="field-trials-commit" data-field-trial="${type}" aria-label="Choose ${escapeText(title)}"${description ? ` aria-describedby="${description}" disabled` : ""}>Choose trials</button>
    </div>
  </article>`;
}

function signedTrials(record) {
  const { id, title, weather, institute, fields, years, required, opens, status, latest } = record;
  return `<article class="field-trials-record" data-trial-status="${escapeText(status)}">
    ${weatherBand(id, weather)}
    <div class="field-trials-option-body">
      <header class="field-trials-record-heading"><h3>${escapeText(title)}</h3><strong>${trialsStatus[status]}</strong></header>
      <div class="field-trials-maturity"><label for="field-trials-progress">Funded trial years <b>${years} / ${required}</b></label>
        <progress id="field-trials-progress" max="${required}" value="${years}"></progress></div>
      ${opens !== null ? `<p>Methods available from <b>${opens}</b>.</p>` : ""}
      ${latest ? `<dl class="field-trials-figures"><div><dt>${latest.year} harvest gain</dt><dd>+${latest.food} food</dd></div>
        <div><dt>${latest.year} weather</dt><dd>${escapeText(latest.weather)}</dd></div></dl>` : ""}
      <div class="field-trials-sites field-trials-signed-sites">${siteButton(institute, "research")}${trialFields(fields)}</div>
    </div>
  </article>`;
}

export function fieldTrialsMarkup({ deadline, institute, funding, pending, bulkBid, options, record }) {
  const needsFunding = (!funding || funding.status === "paused") && (!record || record.status === "paused");
  const firstReason = options[0]?.reason;
  const commonReason = pending ? "Resolve the pending decision before choosing trials."
    : firstReason && options.every(({ reason }) => reason === firstReason) ? firstReason : null;
  const foodPerField = record?.foodPerField ?? options[0]?.foodPerField;
  return `<section class="field-trials" data-sector="education" aria-label="Crop field trials">
    <header class="field-trials-heading">
      ${departmentBadge("education")}
      ${!record ? `<strong>Choose by ${deadline}</strong>` : ""}
      <p>Two funded Education years validate the methods. Each retained trial field adds <b>${foodPerField} food</b> in matching weather.</p>
    </header>
    ${record ? signedTrials(record) : `<div class="field-trials-details">
      ${institute ? siteButton(institute, "research") : ""}
      ${commonReason ? `<p class="field-trials-reason" id="field-trial-common-reason">${escapeText(commonReason)}</p>` : ""}
    </div>
    <div class="field-trials-options">${options.map((option) => trialOption(option, commonReason)).join("")}</div>`}
    ${funding ? `<p class="field-trials-funding">${funding.status === "paused" ? `Education is paused. The appropriation due this year is ${Fiscal.lakh(funding.annualCost)}.`
      : `Education term through ${funding.ends} · Trials are included in this year’s ${Fiscal.lakh(funding.annualCost)} appropriation.`}</p>` : ""}
    ${bulkBid && !record ? '<p class="field-trials-funding">The 1981 bulk freight bid requires Trade & Industry funding that year.</p>' : ""}
    ${needsFunding ? `<button type="button" class="field-trials-priority" data-field-trial-funding>Review Education funding</button>` : ""}
  </section>`;
}
