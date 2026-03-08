// Simple Leaflet map that loads all airports from the OpenFlights dataset
// and filters by country = India.

const MAP_CENTER_INDIA = [22.5, 79]; // Rough center of India
const MAP_ZOOM = 5;

const AIRPORTS_DATA_URL =
  "https://raw.githubusercontent.com/jpatokal/openflights/master/data/airports.dat";

let map;
let markersLayer;
let allAirports = [];

function initMap() {
  map = L.map("map", {
    zoomControl: true,
    attributionControl: true,
  }).setView(MAP_CENTER_INDIA, MAP_ZOOM);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  markersLayer = L.layerGroup().addTo(map);
}

function parseOpenFlightsCSV(text) {
  // airports.dat is a CSV with quoted fields and commas,
  // but we only need a few columns. We'll split lines and then split by comma,
  // being a bit defensive.
  const lines = text.split("\n").filter((line) => line.trim().length > 0);
  const airports = [];

  for (const line of lines) {
    const cols = line.split(",");
    if (cols.length < 8) continue;

    const id = cols[0];
    const name = cols[1]?.replace(/^"|"$/g, "");
    const city = cols[2]?.replace(/^"|"$/g, "");
    const country = cols[3]?.replace(/^"|"$/g, "");
    const iata = cols[4]?.replace(/^"|"$/g, "");
    const icao = cols[5]?.replace(/^"|"$/g, "");
    const lat = parseFloat(cols[6]);
    const lon = parseFloat(cols[7]);

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (country !== "India") continue;

    airports.push({
      id,
      name,
      city,
      country,
      iata,
      icao,
      lat,
      lon,
    });
  }

  return airports;
}

function renderMarkers(airportsToShow) {
  markersLayer.clearLayers();

  airportsToShow.forEach((a) => {
    const marker = L.circleMarker([a.lat, a.lon], {
      radius: 5,
      color: "#38bdf8",
      weight: 1,
      fillColor: "#0ea5e9",
      fillOpacity: 0.85,
    });

    const title = a.name || "Unknown airport";
    const subtitleParts = [a.city, a.country].filter(Boolean);
    const codes = [a.iata, a.icao].filter(Boolean).join(" / ");

    const popupHtml = `
      <div class="popup-title">${title}</div>
      <div class="popup-subtitle">${subtitleParts.join(" • ")}</div>
      <div class="popup-meta">
        ${codes ? `<strong>Codes:</strong> ${codes}<br/>` : ""}
        <strong>Lat/Lon:</strong> ${a.lat.toFixed(3)}, ${a.lon.toFixed(3)}
      </div>
    `;

    marker.bindPopup(popupHtml);
    marker.addTo(markersLayer);
  });

  const statsEl = document.getElementById("stats");
  if (statsEl) {
    statsEl.textContent = `${airportsToShow.length} airports shown`;
  }
}

function setupSearch() {
  const searchInput = document.getElementById("search");
  if (!searchInput) return;

  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    if (!query) {
      renderMarkers(allAirports);
      return;
    }

    const filtered = allAirports.filter((a) => {
      const fields = [
        a.name || "",
        a.city || "",
        a.iata || "",
        a.icao || "",
      ]
        .join(" ")
        .toLowerCase();

      return fields.includes(query);
    });

    renderMarkers(filtered);
  });
}

async function loadAirports() {
  const statsEl = document.getElementById("stats");
  try {
    if (statsEl) {
      statsEl.textContent = "Loading airports…";
    }

    const res = await fetch(AIRPORTS_DATA_URL);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const text = await res.text();
    allAirports = parseOpenFlightsCSV(text);
    renderMarkers(allAirports);
  } catch (err) {
    console.error("Failed to load airports:", err);
    if (statsEl) {
      statsEl.textContent =
        "Failed to load airports. Check your internet connection and try reloading.";
    }
  }
}

window.addEventListener("load", () => {
  initMap();
  setupSearch();
  loadAirports();
});

