// ===== Links tab =====

// Links you add on the site are saved in the browser under this name
const STORAGE_KEY = "aaru-added-links";

// Sidebar groups. A category not listed here goes under "Other".
const GROUPS = {
    "AI & Study": ["AI Tools", "AI Humanizers", "Study Tools"],
    "Learn": ["Coding & Learning", "Math & Science", "Language & Writing", "Research", "Khmer"],
    "Create": ["Design", "Fonts", "Images & Wallpapers"],
    "Build": ["Developer Tools", "Github Repos"],
    "Tools": ["Utilities", "Downloaders", "Everyday"],
    "Read": ["Reading", "Books and papers"],
    "Watch & Listen": ["Movies & Video", "Movies, TV and anime", "Khmer streaming", "Music & Audio"],
    "Play": ["Games", "Genshin Impact", "Game Mods & Servers", "PC games", "Torrents and software"],
};

let fileLinks = [];               // links from data/links.json
let addedLinks = loadAddedLinks(); // links added on the site
let currentCategory = "All";

const sidebar = document.getElementById("category-list");
const categorySelect = document.getElementById("category-select");
const categoryOptions = document.getElementById("category-options");
const results = document.getElementById("results");
const viewTitle = document.getElementById("view-title");
const countText = document.getElementById("count");
const emptyMessage = document.getElementById("empty");
const addForm = document.getElementById("add-form");
const addButton = document.getElementById("add-toggle");
const exportButton = document.getElementById("export");


// ----- Data helpers -----

function loadAddedLinks() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return []; // saved data was broken, start empty
    }
}

function saveAddedLinks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(addedLinks));
}

function allLinks() {
    return fileLinks.concat(addedLinks);
}

// "https://www.github.com/x" -> "github.com"
function getDomain(url) {
    try {
        return new URL(url).hostname.replace("www.", "");
    } catch {
        return url;
    }
}

// How many links are in a category ("All" counts everything)
function countLinks(category) {
    if (category === "All") return allLinks().length;
    return allLinks().filter(link => link.category === category).length;
}

// Groups that have links, like [{ name: "Learn", categories: [...] }]
function getGroups() {
    const used = new Set(allLinks().map(link => link.category));
    const listed = Object.values(GROUPS).flat();
    const result = [];

    for (const name in GROUPS) {
        const categories = GROUPS[name].filter(cat => used.has(cat));
        if (categories.length > 0) result.push({ name, categories });
    }

    const other = [...used].filter(cat => !listed.includes(cat)).sort();
    if (other.length > 0) result.push({ name: "Other", categories: other });

    return result;
}


// ----- Sidebar -----

function openCategory(category) {
    currentCategory = category;
    searchBox.value = "";
    showSidebar();
    showLinks("");
    window.scrollTo(0, 0);
}

function makeSidebarButton(category) {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `<span></span><span class="num">${countLinks(category)}</span>`;
    button.firstChild.textContent = category === "All" ? "All links" : category;

    if (category === currentCategory) button.setAttribute("aria-current", "true");
    button.addEventListener("click", () => openCategory(category));
    return button;
}

function showSidebar() {
    sidebar.innerHTML = "";
    categorySelect.innerHTML = "";
    categoryOptions.innerHTML = "";

    // "All links" at the top
    sidebar.append(makeSidebarButton("All"));
    categorySelect.add(new Option(`All links (${countLinks("All")})`, "All"));

    for (const group of getGroups()) {
        // Desktop sidebar
        const heading = document.createElement("h2");
        heading.textContent = group.name;
        sidebar.append(heading);

        // Phone dropdown
        const optgroup = document.createElement("optgroup");
        optgroup.label = group.name;

        for (const category of group.categories) {
            sidebar.append(makeSidebarButton(category));
            optgroup.append(new Option(`${category} (${countLinks(category)})`, category));
            categoryOptions.append(new Option(category)); // suggestions in the Add form
        }
        categorySelect.append(optgroup);
    }

    categorySelect.value = currentCategory;
}


// ----- One link row -----

// Icon: try Google, then DuckDuckGo. If both fail, the letter stays.
function makeIcon(link) {
    const box = document.createElement("span");
    box.className = "icon";
    box.innerHTML = `<span class="letter"></span><img alt="" loading="lazy">`;
    box.firstChild.textContent = link.title.charAt(0).toUpperCase();

    const img = box.querySelector("img");
    const domain = getDomain(link.url);
    const sources = [
        `https://www.google.com/s2/favicons?sz=64&domain=${domain}`,
        `https://icons.duckduckgo.com/ip3/${domain}.ico`,
    ];

    function tryNext() {
        const next = sources.shift();
        if (next) img.src = next; // nothing left = letter stays
    }

    img.addEventListener("load", () => {
        // Google sends a tiny 16px globe when it has no icon
        if (img.naturalWidth < 32 && img.src.includes("google.com")) tryNext();
        else box.classList.add("has-img");
    });
    img.addEventListener("error", tryNext);

    tryNext();
    return box;
}

function makeLinkRow(link) {
    const item = document.createElement("li");
    item.className = "row";

    // Main line: icon, name, domain
    const a = document.createElement("a");
    a.className = "link";
    a.href = link.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.innerHTML = `<span class="link-text"><span class="name"></span><span class="host"></span></span>`;
    a.querySelector(".name").textContent = link.title;
    a.querySelector(".host").textContent = getDomain(link.url);
    a.prepend(makeIcon(link));
    item.append(a);

    // Arrow button that opens the description
    if (link.description) {
        const more = document.createElement("button");
        more.type = "button";
        more.className = "more";
        more.setAttribute("aria-expanded", "false");
        more.setAttribute("aria-label", `About ${link.title}`);
        more.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>`;

        const desc = document.createElement("p");
        desc.className = "desc";
        desc.textContent = link.description;
        desc.hidden = true;

        more.addEventListener("click", () => {
            desc.hidden = !desc.hidden;
            more.setAttribute("aria-expanded", !desc.hidden);
            item.classList.toggle("open", !desc.hidden);
        });

        item.append(more, desc);
    }

    // Only links added on the site can be deleted
    if (addedLinks.includes(link)) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "delete";
        del.textContent = "Delete";
        del.addEventListener("click", () => {
            addedLinks = addedLinks.filter(other => other !== link);
            saveAddedLinks();
            if (countLinks(currentCategory) === 0) currentCategory = "All";
            showSidebar();
            showLinks("");
        });
        item.append(del);
    }

    return item;
}

// One block: category title + its links
function makeSection(category, links, showTitle) {
    const section = document.createElement("section");

    if (showTitle) {
        const h2 = document.createElement("h2");
        h2.innerHTML = `<button type="button"></button><span class="num">${links.length}</span>`;
        h2.firstChild.textContent = category;
        h2.firstChild.addEventListener("click", () => openCategory(category));
        section.append(h2);
    }

    const list = document.createElement("ul");
    list.className = "links";
    for (const link of links) list.append(makeLinkRow(link));
    section.append(list);

    return section;
}


// ----- Draw the list -----

function showLinks(search) {
    results.innerHTML = "";

    // Search looks through every category, descriptions too
    const shown = allLinks().filter(link => {
        if (search) {
            const text = `${link.title} ${link.url} ${link.category} ${link.description || ""}`;
            return text.toLowerCase().includes(search);
        }
        return currentCategory === "All" || link.category === currentCategory;
    });

    // Title and count
    if (search) viewTitle.textContent = `Results for “${search}”`;
    else if (currentCategory === "All") viewTitle.textContent = "All links";
    else viewTitle.textContent = currentCategory;

    countText.textContent = shown.length + (shown.length === 1 ? " link" : " links");
    emptyMessage.hidden = shown.length > 0;

    // Draw in sidebar order, grouped by category
    const showTitles = search !== "" || currentCategory === "All";
    for (const group of getGroups()) {
        for (const category of group.categories) {
            const links = shown.filter(link => link.category === category);
            if (links.length > 0) results.append(makeSection(category, links, showTitles));
        }
    }
}

function loadLinks() {
    return fetch("data/links.json")
        .then(response => response.json())
        .then(data => { fileLinks = data; })
        .catch(() => {
            emptyMessage.textContent =
                "Could not load data/links.json. Open the site with Live Server or on Vercel.";
        })
        .finally(() => {
            showSidebar();
            showLinks("");
        });
}


// ----- Buttons and form -----

// "Add link" opens and closes the form
addButton.addEventListener("click", () => {
    addForm.hidden = !addForm.hidden;
    addButton.setAttribute("aria-expanded", !addForm.hidden);
    if (!addForm.hidden) document.getElementById("title").focus();
});

addForm.addEventListener("submit", event => {
    event.preventDefault(); // stop page reload

    let url = document.getElementById("url").value.trim();
    if (!url.startsWith("http://") && !url.startsWith("https://")) url = "https://" + url;

    try {
        new URL(url);
    } catch {
        alert("That link doesn't look right. Try something like example.com.");
        return;
    }

    const category = document.getElementById("category").value.trim();
    addedLinks.push({
        title: document.getElementById("title").value.trim(),
        url: url,
        category: category,
        description: document.getElementById("description").value.trim(),
    });
    saveAddedLinks();

    addForm.reset();
    addForm.hidden = true;
    addButton.setAttribute("aria-expanded", "false");
    openCategory(category);
});

// Download all links (file + added) as a new links.json
exportButton.addEventListener("click", () => {
    const text = JSON.stringify(allLinks(), null, 4);
    const file = new Blob([text], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "links.json";
    a.click();
    URL.revokeObjectURL(a.href);
});

categorySelect.addEventListener("change", () => openCategory(categorySelect.value));
