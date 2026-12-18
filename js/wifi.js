// ===== Wi-Fi tab =====

let wifiSpots = [];

const wifiList = document.getElementById("wifi-list");
const wifiCount = document.getElementById("wifi-count");

// Copy text, then show "Copied" on the button for a moment
function copyText(text, button) {
    navigator.clipboard.writeText(text).then(() => {
        button.textContent = "Copied";
        setTimeout(() => { button.textContent = "Copy"; }, 1500);
    });
}

function makeWifiCard(spot) {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
        <h2 class="card-title"></h2>
        <p class="card-sub"></p>
        <dl class="wifi-info">
            <dt>Network</dt><dd class="network"></dd>
            <dt>Password</dt><dd class="password"><code></code></dd>
        </dl>
        <p class="card-note"></p>
        <p class="card-date"></p>`;

    card.querySelector(".card-title").textContent = spot.place;
    card.querySelector(".card-sub").textContent = spot.area;
    card.querySelector(".network").textContent = spot.network;
    card.querySelector(".card-note").textContent = spot.note || "";
    card.querySelector(".card-date").textContent = spot.checked ? `Checked ${spot.checked}` : "";

    const password = card.querySelector(".password");
    if (spot.password) {
        password.querySelector("code").textContent = spot.password;
        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "copy";
        copy.textContent = "Copy";
        copy.addEventListener("click", () => copyText(spot.password, copy));
        password.append(copy);
    } else {
        password.textContent = "No password";
    }

    return card;
}

function showWifi(search) {
    wifiList.innerHTML = "";

    const shown = wifiSpots.filter(spot => {
        const text = `${spot.place} ${spot.area} ${spot.network} ${spot.note || ""}`;
        return text.toLowerCase().includes(search);
    });

    wifiCount.textContent = shown.length + (shown.length === 1 ? " place" : " places");
    for (const spot of shown) wifiList.append(makeWifiCard(spot));
}

function loadWifi() {
    return fetch("data/wifi.json")
        .then(response => response.json())
        .then(data => { wifiSpots = data; })
        .catch(() => { wifiCount.textContent = "Could not load data/wifi.json"; });
}
