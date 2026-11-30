import { World } from "./scenario.js";
import { campaignCapital, campaignName } from "./journey.js";
import { geography } from "./geography";
import { campaignBoundary, jurisdictionFor } from "./journey-map";

export const jurisdictionColors = { governed: 0xf9dfa1, neighbor: 0xadc8be, council: 0xe6a46d };

export const jurisdictionKind = (owner) => owner === World.key ? "governed" : owner === "council" ? "council" : "neighbor";

const names = new Intl.ListFormat("en", { style: "long", type: "conjunction" });
const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => entities[character]);

export function jurisdictionChanges(before, after) {
  const sites = Object.keys(after.owners).filter((hex) => after.owners[hex] !== before.owners[hex]);
  const groups = new Map();
  const works = new Map();
  for (const asset of before.assets) works.set(asset.hex, (works.get(asset.hex) ?? 0) + 1);
  for (const hex of sites) {
    const owner = after.owners[hex];
    if (!groups.has(owner)) groups.set(owner, { towns: [], districts: new Set(), works: 0, sites: 0 });
    const group = groups.get(owner);
    const { town, district } = World.tiles[hex];
    if (town && (town.era ?? World.start) <= after.year) group.towns.push(town.name);
    group.districts.add(World.districts[district]);
    group.works += works.get(hex) ?? 0;
    group.sites++;
  }
  return { sites: new Set(sites), groups };
}

function jurisdictionChart(game, changes = new Set()) {
  const capital = campaignCapital(game);
  const channels = geography.rivers.map(({ points }) => `<polyline points="${points.map((point) => point.join(",")).join(" ")}"/>`).join("");
  const sites = new Set(game.assets.map(({ hex }) => hex));
  const marks = Object.values(World.tiles).flatMap(({ id, town }) => {
    const point = geography.points[id];
    if (!point || (!sites.has(id) && (!town || (town.era ?? World.start) > game.year))) return [];
    const kind = jurisdictionKind(game.owners[id]);
    const [x, y] = point;
    const major = id === capital;
    const mark = kind === "governed"
      ? `<circle r="${major ? 10 : 6}"/>`
      : '<path d="M0 -8L8 0 0 8 -8 0Z"/>';
    return [`<g transform="translate(${x} ${y})" data-control="${kind}"${changes.has(id) ? ' data-changing' : ""}>
      ${changes.has(id) ? '<circle class="jurisdiction-halo" r="13"/>' : ""}${mark}
    </g>`];
  }).join("");
  return `<svg class="jurisdiction-sites" viewBox="0 0 920 570" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <g class="jurisdiction-rivers">${channels}</g>${marks}</svg>`;
}

function transferGroups(after, groups) {
  if (!groups.size) return '<p class="jurisdiction-stays">Site ownership stays as it is.</p>';
  return `<ul class="jurisdiction-changes">${[...groups].map(([owner, result]) => {
    const label = owner === World.key ? campaignName(after) : World.owners[owner] ?? "Adjacent administration";
    const places = result.towns.length ? result.towns : [...result.districts].filter(Boolean);
    const locations = places.length > 4
      ? `<details><summary>${places.length} ${result.towns.length ? "settlements" : "districts"}</summary><span>${escape(names.format(places))}</span></details>`
      : `<span>${escape(names.format(places))}</span>`;
    return `<li data-control="${jurisdictionKind(owner)}"><strong>${escape(label)}</strong>
      <small>${result.sites} ${result.sites === 1 ? "site transfers" : "sites transfer"}${result.works ? ` · ${result.works} ${result.works === 1 ? "work" : "works"}` : ""}</small>${locations}</li>`;
  }).join("")}</ul>`;
}

export function decisionJurisdictionMarkup(before, after, changes) {
  const isHistorical = campaignBoundary(after.year, jurisdictionFor(after)).polygons.length > 0;
  return `<div class="decision-jurisdiction">${isHistorical ? "" : jurisdictionChart(after, changes.sites)}
    ${!isHistorical ? '<p class="jurisdiction-caption">● Your sites · ◇ Other administrations · ◌ Changing hands</p>' : ""}
    ${transferGroups(after, changes.groups)}
    ${campaignCapital(after) !== campaignCapital(before) ? `<p class="jurisdiction-stays">Capital moves to ${escape(World.tiles[campaignCapital(after)].town?.name ?? "its new seat")}.</p>` : ""}
  </div>`;
}

export function currentJurisdictionMarkup(game) {
  const grouped = new Map();
  for (const { id, town } of Object.values(World.tiles)) {
    if (!town || (town.era ?? World.start) > game.year) continue;
    const owner = game.owners[id];
    grouped.set(owner, (grouped.get(owner) ?? 0) + 1);
  }
  return `<section class="chronicle-jurisdiction"><h3>Jurisdiction in ${Math.min(game.year, game.journey.end)}</h3>
    ${jurisdictionChart(game)}<p class="jurisdiction-caption">● Your sites · ◇ Other administrations</p>
    <p>${escape(campaignName(game))} governs ${grouped.get(World.key) ?? 0} settlements on this campaign map.</p>
    <button type="button" id="chronicle-jurisdiction-map">View regional jurisdiction ↗</button></section>`;
}
