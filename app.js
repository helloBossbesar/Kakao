// ================= ISI DATA CHANNEL THINGSPEAK KAMU =================
const CHANNEL_ID   = "3585769";   // Contoh: "2748192"
const READ_API_KEY = "T7MT8S7DF5J592C5"; // Ambil dari tab API Keys -> Read API Key
// =====================================================================

const BMKG_URL = "https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=52.02.07.2005";

let mcChartInstance = null;
let tempChartInstance = null;
let allRawFeeds = [];
let filteredFeeds = [];
let activeFilterDate = "";

let bmkgTemp = null;
let bmkgDesc = "Memuat BMKG...";
let bmkgWeatherText = "Cerah Berawan";

function getWeatherIconSVG(weatherDesc) {
  const desc = (weatherDesc || "").toLowerCase();

  // 5. Badai Petir ("Hujan Petir", "Petir")
  if (desc.includes("petir") || desc.includes("badai")) {
    return `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g class="wx-cloud-float">
          <path d="M18 39H46C50.97 39 55 34.97 55 30C55 25.35 51.47 21.52 46.94 21.05C45.32 14.7 39.56 10 32.7 10C24.58 10 18 16.58 18 24.7C18 25.07 18.02 25.43 18.05 25.79C14.07 26.44 11 29.89 11 34C11 36.76 13.24 39 18 39Z" fill="#64748B" stroke="#475569" stroke-width="2" stroke-linejoin="round"/>
        </g>
        <g class="wx-bolt" style="transform-origin: 32px 46px;">
          <path d="M35 35L26 46H33L29 57L40 44H33L35 35Z" fill="#FACC15" stroke="#CA8A04" stroke-width="1.3" stroke-linejoin="round"/>
        </g>
      </svg>
    `;
  }

  // 4. Hujan ("Hujan Ringan", "Hujan Sedang", "Hujan Lebat", "Hujan Lokal")
  if (desc.includes("hujan") || desc.includes("gerimis")) {
    return `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g class="wx-cloud-float">
          <path d="M18 37H46C50.97 37 55 32.97 55 28C55 23.35 51.47 19.52 46.94 19.05C45.32 12.7 39.56 8 32.7 8C24.58 8 18 14.58 18 22.7C18 23.07 18.02 23.43 18.05 23.79C14.07 24.44 11 27.89 11 32C11 34.76 13.24 37 18 37Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="2" stroke-linejoin="round"/>
        </g>
        <g class="wx-drop-1">
          <path d="M22 41C22 41 19 45.5 19 47.5C19 49.16 20.34 50.5 22 50.5C23.66 50.5 25 49.16 25 47.5C25 45.5 22 41 22 41Z" fill="#0284C7"/>
        </g>
        <g class="wx-drop-2">
          <path d="M33 43C33 43 30 47.5 30 49.5C30 51.16 31.34 52.5 33 52.5C34.66 52.5 36 51.16 36 49.5C36 47.5 33 43 33 43Z" fill="#38BDF8"/>
        </g>
        <g class="wx-drop-3">
          <path d="M44 41C44 41 41 45.5 41 47.5C41 49.16 42.34 50.5 44 50.5C45.66 50.5 47 49.16 47 47.5C47 45.5 44 41 44 41Z" fill="#0284C7"/>
        </g>
      </svg>
    `;
  }

  // 6. Angin Kencang ("Berangin", "Angin Kencang")
  if (desc.includes("angin")) {
    return `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g class="wx-wind-1">
          <path d="M10 24H39C42.31 24 45 21.31 45 18C45 14.69 42.31 12 39 12C36.02 12 33.55 14.17 33.08 17" stroke="#0284C7" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g class="wx-wind-2">
          <path d="M8 34H49C52.31 34 55 31.31 55 28C55 24.69 52.31 22 49 22C46.42 22 44.22 23.63 43.38 25.92" stroke="#64748B" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g class="wx-wind-3">
          <path d="M14 44H42C45.31 44 48 46.69 48 50C48 53.31 45.31 56 42 56C39.24 56 36.92 54.13 36.22 51.59" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>
        </g>
      </svg>
    `;
  }

  // 2. Cerah Berawan ("Cerah Berawan")
  if (desc.includes("cerah berawan")) {
    return `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g class="wx-sun-rays-sm">
          <line x1="22" y1="8" x2="22" y2="12" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="22" y1="32" x2="22" y2="36" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="8" y1="22" x2="12" y2="22" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="32" y1="22" x2="36" y2="22" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="12.1" y1="12.1" x2="14.9" y2="14.9" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="29.1" y1="29.1" x2="31.9" y2="31.9" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="31.9" y1="12.1" x2="29.1" y2="14.9" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="14.9" y1="29.1" x2="12.1" y2="31.9" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>
        </g>
        <circle cx="22" cy="22" r="8" fill="#FBBF24" stroke="#D97706" stroke-width="1.8"/>
        <g class="wx-cloud-float">
          <path d="M21 48H48C52.42 48 56 44.42 56 40C56 35.86 52.86 32.45 48.83 32.04C47.39 26.4 42.27 22.25 36.18 22.25C28.97 22.25 23.12 28.1 23.12 35.31C23.12 35.64 23.14 35.96 23.17 36.28C19.63 36.86 16.92 39.92 16.92 43.56C16.92 46.01 18.75 48 21 48Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" stroke-linejoin="round"/>
        </g>
      </svg>
    `;
  }

  // 3. Berawan / Mendung ("Berawan", "Berawan Tebal", "Udara Kabur")
  if (desc.includes("berawan") || desc.includes("mendung") || desc.includes("kabur") || desc.includes("kabut")) {
    return `
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g class="wx-cloud-drift">
          <path d="M24 35H49C52.87 35 56 31.87 56 28C56 24.38 53.25 21.4 49.73 21.04C48.47 16.1 43.99 12.46 38.67 12.46C32.36 12.46 27.25 17.57 27.25 23.88C27.25 24.17 27.26 24.45 27.29 24.73C24.2 25.24 21.84 27.92 21.84 31.11C21.84 33.26 23.02 35 24 35Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.8" stroke-linejoin="round"/>
        </g>
        <g class="wx-cloud-float">
          <path d="M16 48H43C47.42 48 51 44.42 51 40C51 35.86 47.86 32.45 43.83 32.04C42.39 26.4 37.27 22.25 31.18 22.25C23.97 22.25 18.12 28.1 18.12 35.31C18.12 35.64 18.14 35.96 18.17 36.28C14.63 36.86 11.92 39.92 11.92 43.56C11.92 46.01 13.75 48 16 48Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" stroke-linejoin="round"/>
        </g>
      </svg>
    `;
  }

  // 1. Cerah ("Cerah")
  return `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g class="wx-sun-rays">
        <line x1="32" y1="8" x2="32" y2="14" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <line x1="32" y1="50" x2="32" y2="56" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <line x1="8" y1="32" x2="14" y2="32" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <line x1="50" y1="32" x2="56" y2="32" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <line x1="15.03" y1="15.03" x2="19.27" y2="19.27" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <line x1="44.73" y1="44.73" x2="48.97" y2="48.97" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <line x1="48.97" y1="15.03" x2="44.73" y2="19.27" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <line x1="19.27" y1="44.73" x2="15.03" y2="48.97" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
      </g>
      <circle cx="32" cy="32" r="12.5" fill="#FBBF24" stroke="#D97706" stroke-width="2"/>
    </svg>
  `;
}

function renderBMKGWeatherIcon(weatherDesc) {
  const iconBox = document.getElementById("bmkg-weather-icon");
  if (!iconBox) return;
  iconBox.innerHTML = getWeatherIconSVG(weatherDesc);
}

function mapWMOCodeToIndo(code) {
  const wmo = Number(code);
  if (wmo === 0) return "Cerah";
  if (wmo === 1 || wmo === 2) return "Cerah Berawan";
  if (wmo === 3 || wmo === 45 || wmo === 48) return "Berawan";
  if ([65, 82].includes(wmo)) return "Hujan Lebat";
  if ([51, 53, 55, 56, 57, 61, 63, 66, 67, 80, 81].includes(wmo)) return "Hujan Ringan";
  if ([95, 96, 99].includes(wmo)) return "Hujan Petir";
  return "Cerah Berawan";
}

function applyOutsideWeatherUI(tempVal, huVal, weatherText, sourceLabel) {
  if (tempVal !== null && !isNaN(tempVal)) {
    bmkgTemp = tempVal;
  }

  bmkgWeatherText = weatherText || "Cerah";
  const huStr = huVal !== undefined && huVal !== null && !isNaN(Number(huVal))
    ? `${Math.round(Number(huVal))}%`
    : "--%";
  bmkgDesc = `${bmkgWeatherText} • RH ${huStr} (${sourceLabel})`;

  const suhuLuarEl = document.getElementById("suhu-luar");
  const bmkgDescEl = document.getElementById("bmkg-desc");
  if (suhuLuarEl && bmkgTemp !== null) {
    suhuLuarEl.innerText = `${bmkgTemp.toFixed(1)} °C`;
  }
  if (bmkgDescEl) {
    bmkgDescEl.innerText = bmkgDesc;
  }

  renderBMKGWeatherIcon(bmkgWeatherText);

  if (allRawFeeds.length > 0) {
    renderAllCharts(allRawFeeds);
  }
}

async function fetchBMKGWeather() {
  try {
    const res = await fetch(BMKG_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const listCuaca = data?.data?.[0]?.cuaca?.flat() || [];
    if (!Array.isArray(listCuaca) || listCuaca.length === 0) {
      throw new Error("Data cuaca BMKG kosong");
    }

    const nowMs = Date.now();
    let nearest = listCuaca[0];
    let minDiff = Infinity;

    listCuaca.forEach(item => {
      const ts = new Date(item.datetime || item.local_datetime).getTime();
      if (!isNaN(ts)) {
        const diff = Math.abs(ts - nowMs);
        if (diff < minDiff) {
          minDiff = diff;
          nearest = item;
        }
      }
    });

    const parsedTemp = parseFloat(nearest.t);
    if (isNaN(parsedTemp)) throw new Error("Suhu BMKG tidak valid");

    applyOutsideWeatherUI(
      parsedTemp,
      nearest.hu,
      nearest.weather_desc || "Cerah",
      "BMKG Aik Berik"
    );
  } catch (bmkgErr) {
    // Fallback CORS-safe ke Open-Meteo koordinat Desa Aik Berik, Lombok Tengah
    const openMeteoUrl = "https://api.open-meteo.com/v1/forecast?latitude=-8.5264&longitude=116.3389&current=temperature_2m,relative_humidity_2m,weather_code&timezone=Asia%2FMakassar";
    try {
      const fallbackRes = await fetch(openMeteoUrl);
      if (!fallbackRes.ok) throw new Error(`Open-Meteo HTTP ${fallbackRes.status}`);
      const fallbackData = await fallbackRes.json();
      const current = fallbackData?.current;
      if (!current) throw new Error("Data Open-Meteo kosong");

      const tempVal = parseFloat(current.temperature_2m);
      const huVal = parseFloat(current.relative_humidity_2m);
      const desc = mapWMOCodeToIndo(current.weather_code);

      applyOutsideWeatherUI(tempVal, huVal, desc, "Aik Berik");
    } catch (fallbackErr) {
      if (bmkgTemp === null) {
        bmkgDesc = "Data cuaca tidak tersedia";
        const bmkgDescEl = document.getElementById("bmkg-desc");
        if (bmkgDescEl) bmkgDescEl.innerText = bmkgDesc;
      }
    }
  }
}

function updateRingGauge(scaleNumber, mcValue, isOffline) {
  const gaugeEl = document.getElementById(`ring-gauge-${scaleNumber}`);
  const noteEl = document.getElementById(`sni-note-${scaleNumber}`);
  if (!gaugeEl) return;

  if (isOffline || mcValue === null || isNaN(mcValue)) {
    gaugeEl.style.setProperty("--gauge-color", "#E7E5E4");
    gaugeEl.style.setProperty("--gauge-deg", "0deg");
    if (noteEl) noteEl.innerText = "Menunggu data sensor aktif";
    return;
  }

  if (mcValue > 0 && mcValue <= 7.5) {
    gaugeEl.style.setProperty("--gauge-color", "#15803D");
    gaugeEl.style.setProperty("--gauge-deg", "360deg");
    if (noteEl) noteEl.innerText = "Target SNI tercapai (≤ 7,5%)";
  } else {
    // Skala progres pengeringan kakao dari ~60% menuju target 7.5%
    const progressPct = Math.max(8, Math.min(96, ((60 - mcValue) / (60 - 7.5)) * 100));
    const deg = (progressPct * 3.6).toFixed(1);
    gaugeEl.style.setProperty("--gauge-color", "#D97706");
    gaugeEl.style.setProperty("--gauge-deg", `${deg}deg`);
    if (noteEl) noteEl.innerText = "Proses pengeringan menuju ≤ 7,5%";
  }
}

async function fetchData() {
  const url = `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds.json?api_key=${READ_API_KEY}&results=8000`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const feeds = data.feeds;

    if (!feeds || feeds.length === 0) return;

    allRawFeeds = feeds;

    // Ambil data paling terakhir secara real-time
    const latest = allRawFeeds[allRawFeeds.length - 1];
    const mc1     = parseFloat(latest.field1 || 0);
    const mc2     = parseFloat(latest.field2 || 0);
    const mc3     = parseFloat(latest.field3 || 0);
    const berat1  = parseFloat(latest.field4 || 0);
    const berat2  = parseFloat(latest.field5 || 0);
    const berat3  = parseFloat(latest.field6 || 0);
    const suhuDlm = parseFloat(latest.field7 || 0);
    const rhDlm   = parseFloat(latest.field8 || 0);

    // Deteksi apakah perangkat offline (tidak mengirim data > 60 detik)
    const selisihDetik = (Date.now() - new Date(latest.created_at).getTime()) / 1000;
    const isOffline = selisihDetik > 60;
    const badge = document.getElementById("status-badge");
    const bmkgDescEl = document.getElementById("bmkg-desc");

    if (isOffline) {
      // Reset tampilan kartu sensor ESP32 saat offline
      document.getElementById("mc-1").innerText       = "-- %";
      document.getElementById("mc-2").innerText       = "-- %";
      document.getElementById("mc-3").innerText       = "-- %";
      document.getElementById("berat-1").innerText    = "-- g";
      document.getElementById("berat-2").innerText    = "-- g";
      document.getElementById("berat-3").innerText    = "-- g";
      document.getElementById("suhu-dalam").innerText = "-- °C";
      document.getElementById("rh-dalam").innerText   = "-- %";

      updateRingGauge(1, null, true);
      updateRingGauge(2, null, true);
      updateRingGauge(3, null, true);

      // Kartu Suhu Luar tetap mempertahankan data BMKG jika tersedia
      document.getElementById("suhu-luar").innerText =
        bmkgTemp !== null ? `${bmkgTemp.toFixed(1)} °C` : "-- °C";
      if (bmkgDescEl) bmkgDescEl.innerText = bmkgDesc;

      document.getElementById("last-update").innerText =
        `Perangkat Offline (Data terakhir: ${formatTanggalIndo(latest.created_at)} | ${formatJamIndo(latest.created_at)})`;

      badge.innerText = "Perangkat Offline";
      badge.className = "badge badge-offline";
    } else {
      // Perangkat online: tampilkan pembacaan sensor aktif
      document.getElementById("mc-1").innerText       = `${mc1.toFixed(1)} %`;
      document.getElementById("mc-2").innerText       = `${mc2.toFixed(1)} %`;
      document.getElementById("mc-3").innerText       = `${mc3.toFixed(1)} %`;
      document.getElementById("berat-1").innerText    = `${berat1.toFixed(1)} g`;
      document.getElementById("berat-2").innerText    = `${berat2.toFixed(1)} g`;
      document.getElementById("berat-3").innerText    = `${berat3.toFixed(1)} g`;
      document.getElementById("suhu-dalam").innerText = `${suhuDlm.toFixed(1)} °C`;
      document.getElementById("rh-dalam").innerText   = `${rhDlm.toFixed(0)} %`;

      updateRingGauge(1, mc1, false);
      updateRingGauge(2, mc2, false);
      updateRingGauge(3, mc3, false);

      // Kartu Suhu Luar 100% dari BMKG Desa Aik Berik
      document.getElementById("suhu-luar").innerText =
        bmkgTemp !== null ? `${bmkgTemp.toFixed(1)} °C` : "-- °C";
      if (bmkgDescEl) bmkgDescEl.innerText = bmkgDesc;

      // Format waktu update terakhir (WITA / lokal HP)
      const waktu = new Date(latest.created_at).toLocaleTimeString("id-ID", {
        hour: "2-digit", minute: "2-digit", second: "2-digit"
      });
      document.getElementById("last-update").innerText = `Update terakhir: ${waktu}`;

      // Indikator otomatis target kering SNI biji kakao (<= 7.5%)
      const activeMCs = [mc1, mc2, mc3].filter(val => val > 0);
      if (activeMCs.length > 0 && activeMCs.every(val => val <= 7.5)) {
        badge.innerText = "Kering Standar SNI (<=7.5%)";
        badge.className = "badge badge-ok";
      } else {
        badge.innerText = "Proses Pengeringan";
        badge.className = "badge badge-warn";
      }
    }

    // Siapkan data grafik (30 data terakhir; nol-kan sensor ESP32 jika perangkat offline)
    const chartFeeds = allRawFeeds.slice(-30);
    const labels = chartFeeds.map(f =>
      new Date(f.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    );
    const arrMc1  = isOffline ? chartFeeds.map(() => 0) : chartFeeds.map(f => parseFloat(f.field1 || 0));
    const arrMc2  = isOffline ? chartFeeds.map(() => 0) : chartFeeds.map(f => parseFloat(f.field2 || 0));
    const arrMc3  = isOffline ? chartFeeds.map(() => 0) : chartFeeds.map(f => parseFloat(f.field3 || 0));
    const arrTIn  = isOffline ? chartFeeds.map(() => 0) : chartFeeds.map(f => parseFloat(f.field7 || 0));
    const arrTOut = chartFeeds.map(() => (bmkgTemp !== null ? bmkgTemp : 0));

    renderCharts(labels, arrMc1, arrMc2, arrMc3, arrTIn, arrTOut);

    // Pertahankan filter tanggal saat auto-refresh 20 detik
    const filterDateInput = document.getElementById("filter-date");
    const selectedDate = filterDateInput ? filterDateInput.value : "";

    if (!selectedDate) {
      activeFilterDate = "";
      filteredFeeds = downsampleByInterval(allRawFeeds, 288);
      renderHistoryTable(filteredFeeds);
    } else if (selectedDate === formatLocalDateYMD(new Date()) || activeFilterDate !== selectedDate) {
      await applyFilter();
    }
  } catch (err) {
    document.getElementById("last-update").innerText = "Gagal memuat data (cek koneksi / API Key)";
  }
}

function renderAllCharts(feeds) {
  if (!feeds || feeds.length === 0) return;

  // Pertahankan deteksi offline agar pembaruan BMKG tidak memunculkan data lama ESP32
  const latest = feeds[feeds.length - 1];
  const isOffline = (Date.now() - new Date(latest.created_at).getTime()) / 1000 > 60;

  // Siapkan data grafik (gunakan 30 data terakhir agar tetap bersih dan tidak padat)
  const chartFeeds = feeds.slice(-30);
  const labels = chartFeeds.map(f =>
    new Date(f.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
  );

  const arrMc1  = isOffline ? chartFeeds.map(() => 0) : chartFeeds.map(f => parseFloat(f.field1 || 0));
  const arrMc2  = isOffline ? chartFeeds.map(() => 0) : chartFeeds.map(f => parseFloat(f.field2 || 0));
  const arrMc3  = isOffline ? chartFeeds.map(() => 0) : chartFeeds.map(f => parseFloat(f.field3 || 0));
  const arrTIn  = isOffline ? chartFeeds.map(() => 0) : chartFeeds.map(f => parseFloat(f.field7 || 0));
  const arrTOut = chartFeeds.map(() => (bmkgTemp !== null ? bmkgTemp : 0));

  renderCharts(labels, arrMc1, arrMc2, arrMc3, arrTIn, arrTOut);
}

function createSoftGradient(ctx, rgbaTop, rgbaBottom) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 260);
  gradient.addColorStop(0, rgbaTop);
  gradient.addColorStop(1, rgbaBottom);
  return gradient;
}

function getEditorialChartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false
    },
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: {
          color: "#78716C",
          usePointStyle: true,
          pointStyle: "circle",
          boxWidth: 8,
          boxHeight: 8,
          font: {
            family: "'Plus Jakarta Sans', sans-serif",
            size: 12,
            weight: "600"
          }
        }
      },
      tooltip: {
        backgroundColor: "#1C1917",
        titleColor: "#F5F4F0",
        bodyColor: "#F5F4F0",
        padding: 10,
        cornerRadius: 10,
        titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 12 },
        bodyFont: { family: "'JetBrains Mono', monospace", size: 12 }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: "#78716C",
          maxTicksLimit: 8,
          font: { family: "'JetBrains Mono', monospace", size: 11 }
        }
      },
      y: {
        grid: {
          color: "#F0EDE6",
          drawTicks: false
        },
        border: { display: false },
        ticks: {
          color: "#78716C",
          padding: 8,
          font: { family: "'JetBrains Mono', monospace", size: 11 }
        }
      }
    }
  };
}

function renderCharts(labels, mc1, mc2, mc3, tIn, tOut) {
  const ctx1 = document.getElementById("mcChart").getContext("2d");
  if (mcChartInstance) mcChartInstance.destroy();

  const amberFill = createSoftGradient(ctx1, "rgba(217, 119, 6, 0.16)", "rgba(217, 119, 6, 0.0)");

  mcChartInstance = new Chart(ctx1, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "MC Timbangan 1 (%)",
          data: mc1,
          borderColor: "#D97706",
          backgroundColor: amberFill,
          borderWidth: 2.5,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.4,
          fill: true
        },
        {
          label: "MC Timbangan 2 (%)",
          data: mc2,
          borderColor: "#15803D",
          borderWidth: 2.2,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.4,
          fill: false
        },
        {
          label: "MC Timbangan 3 (%)",
          data: mc3,
          borderColor: "#0284C7",
          borderWidth: 2.2,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.4,
          fill: false
        }
      ]
    },
    options: getEditorialChartOptions()
  });

  const ctx2 = document.getElementById("tempChart").getContext("2d");
  if (tempChartInstance) tempChartInstance.destroy();

  const tempAmberFill = createSoftGradient(ctx2, "rgba(217, 119, 6, 0.2)", "rgba(217, 119, 6, 0.0)");
  const sageFill = createSoftGradient(ctx2, "rgba(21, 128, 61, 0.14)", "rgba(21, 128, 61, 0.0)");

  tempChartInstance = new Chart(ctx2, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Suhu Dalam Dome (°C)",
          data: tIn,
          borderColor: "#D97706",
          backgroundColor: tempAmberFill,
          borderWidth: 2.5,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.4,
          fill: true
        },
        {
          label: "Suhu Luar BMKG (°C)",
          data: tOut,
          borderColor: "#15803D",
          backgroundColor: sageFill,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.4,
          fill: true
        }
      ]
    },
    options: getEditorialChartOptions()
  });
}

// Helper format tanggal dan jam Indonesia untuk status update
function formatTanggalIndo(dateStr) {
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function formatJamIndo(dateStr) {
  return new Date(dateStr).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

// Helper konversi tanggal Date object ke string format YYYY-MM-DD lokal
function formatLocalDateYMD(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Resampling Time-Bucket per interval 4,8 menit (288 detik = maks. 300 data per 24 jam)
function downsampleByInterval(feeds, intervalSeconds = 288) {
  if (!feeds || feeds.length === 0) return [];

  const intervalMs = intervalSeconds * 1000;
  const sortedAsc = [...feeds].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  const bucketMap = new Map();
  for (const feed of sortedAsc) {
    const ts = new Date(feed.created_at).getTime();
    if (isNaN(ts)) continue;
    const bucket = Math.floor(ts / intervalMs);
    if (!bucketMap.has(bucket)) {
      bucketMap.set(bucket, feed);
    }
  }

  return Array.from(bucketMap.values());
}

// Query langsung ke ThingSpeak saat filter tanggal dipilih
async function applyFilter() {
  const filterDateInput = document.getElementById("filter-date");
  const countEl = document.getElementById("history-count");
  const tbody = document.getElementById("history-tbody");
  const selectedDate = filterDateInput ? filterDateInput.value : "";

  if (!selectedDate) {
    activeFilterDate = "";
    filteredFeeds = downsampleByInterval(allRawFeeds, 288);
    renderHistoryTable(filteredFeeds);
    return;
  }

  if (countEl) {
    countEl.innerText = "Memuat arsip tanggal...";
  }

  const archiveUrl = `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds.json?api_key=${READ_API_KEY}&start=${selectedDate}%2000:00:00&end=${selectedDate}%2023:59:59&timezone=Asia%2FMakassar&results=8000`;

  try {
    const res = await fetch(archiveUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rawDateFeeds = data.feeds || [];

    activeFilterDate = selectedDate;
    filteredFeeds = downsampleByInterval(rawDateFeeds, 288);
    renderHistoryTable(filteredFeeds);
  } catch (err) {
    activeFilterDate = selectedDate;
    filteredFeeds = [];
    if (countEl) {
      countEl.innerText = "Gagal memuat arsip tanggal (cek koneksi)";
    }
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="10" class="table-empty">Gagal memuat data arsip dari server</td></tr>`;
    }
  }
}

// Reset filter tanggal dan tampilkan seluruh data teresampling
function resetFilter() {
  const filterInput = document.getElementById("filter-date");
  if (filterInput) {
    filterInput.value = "";
  }
  activeFilterDate = "";
  filteredFeeds = downsampleByInterval(allRawFeeds, 288);
  renderHistoryTable(filteredFeeds);
}

// Render tabel riwayat
function renderHistoryTable(feeds = filteredFeeds) {
  const tbody = document.getElementById("history-tbody");
  const countEl = document.getElementById("history-count");
  if (!tbody) return;

  // Urutkan dari waktu terbaru di paling atas
  const sortedFeeds = [...feeds].reverse();

  if (countEl) {
    countEl.innerText = `Menampilkan ${feeds.length} data (Interval 4,8 menit / maks. 300 data per 24 jam)`;
  }

  if (sortedFeeds.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10" class="table-empty">Tidak ada data untuk tanggal ini</td></tr>`;
    return;
  }

  const rowsHtml = sortedFeeds.map(feed => {
    const dateObj = new Date(feed.created_at);
    const tglStr = dateObj.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
    const jamStr = dateObj.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    const mc1     = parseFloat(feed.field1 || 0).toFixed(1);
    const mc2     = parseFloat(feed.field2 || 0).toFixed(1);
    const mc3     = parseFloat(feed.field3 || 0).toFixed(1);
    const berat1  = parseFloat(feed.field4 || 0).toFixed(1);
    const berat2  = parseFloat(feed.field5 || 0).toFixed(1);
    const berat3  = parseFloat(feed.field6 || 0).toFixed(1);
    const suhuDlm = parseFloat(feed.field7 || 0).toFixed(1);
    const rhDlm   = parseFloat(feed.field8 || 0).toFixed(0);

    return `
      <tr>
        <td>${tglStr}</td>
        <td class="mono">${jamStr}</td>
        <td class="mono">${mc1} %</td>
        <td class="mono">${berat1} g</td>
        <td class="mono">${mc2} %</td>
        <td class="mono">${berat2} g</td>
        <td class="mono">${mc3} %</td>
        <td class="mono">${berat3} g</td>
        <td class="mono">${suhuDlm} °C</td>
        <td class="mono">${rhDlm} %</td>
      </tr>
    `;
  }).join("");

  tbody.innerHTML = rowsHtml;
}

// Export data yang sedang ditampilkan (teresampling) ke file CSV / Excel
function exportCSV() {
  const sortedFeeds = [...filteredFeeds].reverse();

  if (sortedFeeds.length === 0) {
    alert("Tidak ada data untuk diekspor!");
    return;
  }

  const filterDateInput = document.getElementById("filter-date");
  const selectedDate = filterDateInput && filterDateInput.value ? filterDateInput.value : formatLocalDateYMD(new Date());
  const filename = `Riwayat_Kakao_${selectedDate}.csv`;

  // Header CSV berurutan
  const headers = [
    "Hari, Tanggal & Bulan",
    "Jam",
    "MC 1 (%)",
    "Berat 1 (g)",
    "MC 2 (%)",
    "Berat 2 (g)",
    "MC 3 (%)",
    "Berat 3 (g)",
    "Suhu Dlm (°C)",
    "RH Dlm (%)"
  ];

  const csvRows = [
    headers.map(h => `"${h}"`).join(",")
  ];

  sortedFeeds.forEach(feed => {
    const dateObj = new Date(feed.created_at);
    const tglStr = dateObj.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
    const jamStr = dateObj.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    const mc1     = parseFloat(feed.field1 || 0).toFixed(1);
    const mc2     = parseFloat(feed.field2 || 0).toFixed(1);
    const mc3     = parseFloat(feed.field3 || 0).toFixed(1);
    const berat1  = parseFloat(feed.field4 || 0).toFixed(1);
    const berat2  = parseFloat(feed.field5 || 0).toFixed(1);
    const berat3  = parseFloat(feed.field6 || 0).toFixed(1);
    const suhuDlm = parseFloat(feed.field7 || 0).toFixed(1);
    const rhDlm   = parseFloat(feed.field8 || 0).toFixed(0);

    const row = [
      `"${tglStr.replace(/"/g, '""')}"`,
      `"${jamStr}"`,
      `"${mc1} %"`,
      `"${berat1} g"`,
      `"${mc2} %"`,
      `"${berat2} g"`,
      `"${mc3} %"`,
      `"${berat3} g"`,
      `"${suhuDlm} °C"`,
      `"${rhDlm} %"`
    ];
    csvRows.push(row.join(","));
  });

  const csvContent = csvRows.join("\r\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);

  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Render ikon cuaca awal, lalu muat data BMKG & ThingSpeak
renderBMKGWeatherIcon(bmkgWeatherText);
fetchBMKGWeather();
fetchData();
setInterval(fetchData, 20000);
setInterval(fetchBMKGWeather, 900000);
