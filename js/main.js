// ===== Tabs, search, theme, keyboard =====

const searchBox = document.getElementById("search");
const themeButton = document.getElementById("theme");

// Placeholder text for the search box on each tab
const SEARCH_HINTS = {
    links: "Search links",
    wifi: "Search places",
    telegram: "Search groups",
};

// Which tab is open, from the address: "#wifi" -> "wifi"
function currentTab() {
    const tab = location.hash.slice(1);
    return SEARCH_HINTS[tab] ? tab : "links";
}

// Redraw the open tab with the current search text
function refresh() {
    const search = searchBox.value.trim().toLowerCase();
    const tab = currentTab();

    if (tab === "links") showLinks(search);
    if (tab === "wifi") showWifi(search);
    if (tab === "telegram") showTelegram(search);
}

// Show one tab, hide the others
function openTab() {
    const tab = currentTab();

    document.getElementById("tab-links").hidden = tab !== "links";
    document.getElementById("tab-wifi").hidden = tab !== "wifi";
    document.getElementById("tab-telegram").hidden = tab !== "telegram";
    document.body.dataset.tab = tab; // CSS hides "Add link" on other tabs

    for (const link of document.querySelectorAll(".tabs a")) {
        if (link.dataset.tab === tab) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    }

    searchBox.value = "";
    searchBox.placeholder = SEARCH_HINTS[tab];
    refresh();
    window.scrollTo(0, 0);
}

// Light / dark switch, saved in the browser
themeButton.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("aaru-theme", next);
});

searchBox.addEventListener("input", refresh);
window.addEventListener("hashchange", openTab);

// Keyboard: "/" goes to search, Esc clears it
document.addEventListener("keydown", event => {
    const typing = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName);

    if (event.key === "/" && !typing) {
        event.preventDefault();
        searchBox.focus();
    }
    if (event.key === "Escape" && document.activeElement === searchBox) {
        searchBox.value = "";
        refresh();
    }
});

// Start: load all three files, then show the right tab
Promise.all([loadLinks(), loadWifi(), loadTelegram()]).then(openTab);
