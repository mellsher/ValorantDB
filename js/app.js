import { getAgents, getMaps } from "./api.js";
import { getFavorites, toggleFavorite, isFavorite } from "./storage.js";

let agents = [];
let maps = [];
let currentPage = "agents";
let currentItem = null;
let searchTimer;

const container = document.getElementById("itemsContainer");
const statusMessage = document.getElementById("statusMessage");
const searchInput = document.getElementById("searchInput");
const roleFilter = document.getElementById("roleFilter");
const modal = document.getElementById("modal");

async function loadData() {
    statusMessage.textContent = "Загрузка данных...";
    try {
        const results = await Promise.all([getAgents(), getMaps()]);
        agents = results[0];
        maps = results[1];
        fillRoleFilter();
        renderItems();
    } catch (error) {
        statusMessage.textContent = error.message + "Проверь подключение к интернету.";
    }
}

function fillRoleFilter() {
    const roles = [];

    agents.forEach(function(agent) {
        if (agent.role && !roles.includes(agent.role.displayName)) {
            roles.push(agent.role.displayName);
        }
    });

    roles.sort();

    roles.forEach(function(role) {
        const option = document.createElement("option");
        option.value = role;
        option.textContent = role;
        roleFilter.appendChild(option);
    });
}

function getCurrentItems() {
    if (currentPage === "agents") return agents;
    if (currentPage === "maps") return maps;

    const favoriteIds = getFavorites();
    return agents.concat(maps).filter(function(item) {
        return favoriteIds.includes(item.uuid);
    });
}

function renderItems() {
    container.innerHTML = "";

    let items = getCurrentItems();
    const searchText = searchInput.value.trim().toLowerCase();
    const selectedRole = roleFilter.value;

    items = items.filter(function(item) {
        const name = (item.displayName || "").toLowerCase();
        const matchesSearch = name.includes(searchText);

        let matchesRole = true;
        if (currentPage === "agents" && selectedRole !== "all") {
            matchesRole = item.role && item.role.displayName === selectedRole;
        }

        return matchesSearch && matchesRole;
    });

    statusMessage.textContent = items.length ? "" : "Ничего не найдено.";

    items.forEach(function(item) {
        const card = document.createElement("article");
        card.className = "item-card";
        if (currentPage === "maps") card.classList.add("map-card");

        const image = document.createElement("img");
        image.src = getImage(item);
        image.alt = item.displayName || "Изображение";
        image.loading = "lazy";

        const info = document.createElement("div");
        info.className = "card-info";

        const title = document.createElement("h3");
        title.textContent = item.displayName || "Без названия";

        const subtitle = document.createElement("p");
        subtitle.textContent = getSubtitle(item);

        info.append(title, subtitle);
        card.append(image, info);
        card.addEventListener("click", function() {
            openModal(item);
        });
        container.append(card);
    });

    document.getElementById("favoriteCount").textContent = getFavorites().length;
}

function getImage(item) {
    if (item.role) {
        return item.fullPortrait || item.displayIcon || "";
    }
    return item.splash || item.listViewIcon || item.displayIcon || "";
}

function getSubtitle(item) {
    if (item.role) return item.role.displayName;
    return "Карта VALORANT";
}

function getModalImage(item) {
    if (item.role) {
        return getImage(item);
    }
    return item.displayIcon || item.splash || item.listViewIcon || "";
}

function cleanValorantText(text) {
    if (!text) return "";
    return text
        .replace(/<[^>]*>/g, "")
        .replace(/\s{2,}/g, " ")
        .trim();
}

function openModal(item) {
    currentItem = item;

    document.getElementById("modalImage").src = getImage(item);
    document.getElementById("modalImage").alt = item.displayName || "";
    document.getElementById("modalTitle").textContent = item.displayName || "";
    document.getElementById("modalSubtitle").textContent = getSubtitle(item);

    const modalImage = document.getElementById("modalImage");
    modalImage.src = getModalImage(item);
    modalImage.alt = item.displayName || "";
    modalImage.classList.toggle("map-minimap", !item.role);

    const description = item.description || item.narrativeDescription ||
        item.tacticalDescription || "Описание для этого элемента пока отсутствует.";
    document.getElementById("modalDescription").textContent = description;

    const extra = document.getElementById("modalExtra");
    extra.innerHTML = "";

    if (item.abilities && item.abilities.length) {
        item.abilities.forEach(function(ability) {
            const block = document.createElement("div");
            block.className = "ability";

            const name = document.createElement("h4");
            name.textContent = ability.displayName || "Способность";

            const text = document.createElement("p");
            text.textContent = cleanValorantText(ability.description || "");

            block.append(name, text);
            extra.append(block);
        });
    }

    updateFavoriteButton();
    modal.classList.remove("hidden");
}

function updateFavoriteButton() {
    const button = document.getElementById("modalFavorite");
    button.textContent = isFavorite(currentItem.uuid)
        ? "Убрать из избранного"
        : "Добавить в избранное";
}

function closeModal() {
    modal.classList.add("hidden");
    currentItem = null;
}

function changePage(page) {
    currentPage = page;

    document.querySelectorAll(".nav-button").forEach(function(button) {
        button.classList.toggle("active", button.dataset.page === page);
    });

    const titles = {
        agents: ["АГЕНТЫ VALORANT", "Знакомься с персонажами и изучай их способности."],
        maps: ["КАРТЫ VALORANT", "Изучай игровые локации."],
        favorites: ["ИЗБРАННОЕ", "Все элементы, которые ты сохранил."]
    };

    document.getElementById("pageTitle").textContent = titles[page][0];
    document.getElementById("pageDescription").textContent = titles[page][1];

    searchInput.value = "";
    roleFilter.value = "all";
    roleFilter.style.display = page === "agents" ? "block" : "none";
    renderItems();
}

document.querySelectorAll(".nav-button").forEach(function(button) {
    button.addEventListener("click", function() {
        changePage(button.dataset.page);
    });
});

searchInput.addEventListener("input", function() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderItems, 200);
});

roleFilter.addEventListener("change", renderItems);

document.getElementById("modalFavorite").addEventListener("click", function() {
    if (!currentItem) return;
    toggleFavorite(currentItem.uuid);
    updateFavoriteButton();
    renderItems();
});

document.getElementById("closeModal").addEventListener("click", closeModal);

modal.addEventListener("click", function(event) {
    if (event.target === modal) closeModal();
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") closeModal();
});

document.getElementById("homeButton").addEventListener("click", function(event) {
    event.preventDefault();
    changePage("agents");
});

roleFilter.style.display = "block";
loadData();
