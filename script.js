const storageKey = "aaru-added-links";

let fileLinks = [];
let addedLinks = loadAddedLinks();
let currentCategory = "All";

const categoryList = document.getElementById("category-list");
const categoryOptions = document.getElementById("category-options");
const linkList = document.getElementById("link-list");
const countText = document.getElementById("count");
const emptyMessage = document.getElementById("empty");
const searchBox = document.getElementById("search");
const addForm = document.getElementById("add-form");
const exportButton = document.getElementById("export");

function loadAddedLinks() {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    return JSON.parse(saved);
  }
  return [];
}

function saveAddedLinks() {
  localStorage.setItem(storageKey, JSON.stringify(addedLinks));
} 

function allLinks() {
  return fileLinks.concat(addedLinks);
}

function getHost(url) {
  return new URL(url).hostname.replace("www.", "");
}

function makeFallback(title) {
  const tile = document.createElement("span");
  tile.className = "icon-fallback";
  tile.textContent = title.charAt(0).toUpperCase();
  return tile;
}

function makeIcon(link) {
  const icon = document.createElement("img");
  icon.className = "icon";
  icon.alt = "";
  icon.loading = "lazy";
  icon.src =
    "https://www.google.com/s2/favicons?sz=64&domain=" + getHost(link.url);

  function useFallback() {
    icon.replaceWith(makeFallback(link.title));
  }

  icon.addEventListener("error", useFallback);
  icon.addEventListener("load", function () {
    if (icon.naturalWidth < 32) {
      useFallback();
    }
  });

  return icon;
}

function getCategories() {
  const names = allLinks().map(function (link) {
    return link.category;
  });
  return [...new Set(names)].sort();
}

function countIn(category) {
  if (category === "All") {
    return allLinks().length;
  }
  return allLinks().filter(function (link) {
    return link.category === category;
  }).length;
}

function showCategories() {
  categoryList.innerHTML = "";
  categoryOptions.innerHTML = "";

  ["All"].concat(getCategories()).forEach(function (name) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    const label = document.createElement("div");
    const count = document.createElement("span");

    label.textContent = name;
    count.textContent = countIn(name);
    button.appendChild(label);
    button.appendChild(count);

    if (name === currentCategory) {
      button.className = "active";
    }
    button.addEventListener("click", function () {
      currentCategory = name;
      showCategories();
      showLinks();
    });
    item.appendChild(button);
    categoryList.appendChild(item);

    if (name !== "All") {
      const option = document.createElement("option");
      option.value = name;
      categoryOptions.appendChild(option);
    }
  });
}

function showLinks() {
  const search = searchBox.value.toLowerCase();
  linkList.innerHTML = "";

  const shown = allLinks().filter(function (link) {
    const rightCategory =
      currentCategory === "All" || link.category === currentCategory;
    const matchesSearch =
      link.title.toLowerCase().includes(search) ||
      link.url.toLowerCase().includes(search);
    return rightCategory && matchesSearch;
  });

  countText.textContent =
    shown.length + (shown.length === 1 ? " link" : " links");
  emptyMessage.hidden = shown.length > 0;

  shown.forEach(function (link) {
    const item = document.createElement("li");
    item.className = "link-item";

    const text = document.createElement("div");
    text.className = "link-text";
    const anchor = document.createElement("a");
    anchor.href = link.url;
    anchor.textContent = link.title;
    anchor.target = "_blank";
    anchor.rel = "noopener";
    const host = document.createElement("small");
    host.textContent = getHost(link.url);
    text.appendChild(anchor);
    text.appendChild(host);

    item.appendChild(makeIcon(link));
    item.appendChild(text);

    if (addedLinks.includes(link)) {
      const removeButton = document.createElement("button");
      removeButton.className = "delete";
      removeButton.textContent = "Delete";
      removeButton.addEventListener("click", function () {
        addedLinks = addedLinks.filter(function (other) {
          return other !== link;
        });
        saveAddedLinks();
        if (!getCategories().includes(currentCategory)) {
          currentCategory = "All";
        }
        showCategories();
        showLinks();
      });
      item.appendChild(removeButton);
    }

    linkList.appendChild(item);
  });
}

addForm.addEventListener("submit", function (event) {
  event.preventDefault();

  let url = document.getElementById("url").value.trim();
  if (!url.startsWith("http")) {
    url = "https://" + url;
  }

  try {
    new URL(url);
  } catch (error) {
    alert("That link doesn't look right.");
    return;
  }

  addedLinks.push({
    title: document.getElementById("title").value.trim(),
    url: url,
    category: document.getElementById("category").value.trim(),
  });

  saveAddedLinks();
  addForm.reset();
  showCategories();
  showLinks();
});

exportButton.addEventListener("click", function () {
  const text = JSON.stringify(allLinks(), null, 2);
  const file = new Blob([text], { type: "application/json" });
  const download = document.createElement("a");
  download.href = URL.createObjectURL(file);
  download.download = "links.json";
  download.click();
  URL.revokeObjectURL(download.href);
});

searchBox.addEventListener("input", showLinks);

fetch("links.json")
  .then(function (response) {
    return response.json();
  })
  .then(function (data) {
    fileLinks = data;
  })
  .catch(function () {
    emptyMessage.textContent =
      "Could not load links.json. Run the site with a local server.";
  })
  .finally(function () {
    showCategories();
    showLinks();
  });
