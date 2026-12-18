// ===== Telegram tab =====

let telegramGroups = [];

const telegramList = document.getElementById("telegram-list");
const telegramCount = document.getElementById("telegram-count");

function makeTelegramCard(group) {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
        <p class="tag"></p>
        <h2 class="card-title"></h2>
        <p class="card-note"></p>
        <a class="join primary" target="_blank" rel="noopener noreferrer">Open in Telegram</a>`;

    card.querySelector(".tag").textContent = group.topic || "Group";
    card.querySelector(".card-title").textContent = group.name;
    card.querySelector(".card-note").textContent = group.description || "";

    const join = card.querySelector(".join");
    if (group.link) {
        join.href = group.link;
    } else {
        // No link yet: show a quiet hint instead of a button
        join.replaceWith(Object.assign(document.createElement("p"), {
            className: "card-date",
            textContent: "No link yet. Add it in data/telegram.json.",
        }));
    }

    return card;
}

function showTelegram(search) {
    telegramList.innerHTML = "";

    const shown = telegramGroups.filter(group => {
        const text = `${group.name} ${group.topic || ""} ${group.description || ""}`;
        return text.toLowerCase().includes(search);
    });

    telegramCount.textContent = shown.length + (shown.length === 1 ? " group" : " groups");
    for (const group of shown) telegramList.append(makeTelegramCard(group));
}

function loadTelegram() {
    return fetch("data/telegram.json")
        .then(response => response.json())
        .then(data => { telegramGroups = data; })
        .catch(() => { telegramCount.textContent = "Could not load data/telegram.json"; });
}
