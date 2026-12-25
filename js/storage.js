const STORAGE_KEY = "valorant-favorites";

export function getFavorites() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.log("Не получилось прочитать избранное", error);
        return [];
    }
}

export function saveFavorites(favorites) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
}

export function isFavorite(id) {
    const favorites = getFavorites();
    return favorites.includes(id);
}

export function toggleFavorite(id) {
    let favorites = getFavorites();

    if (favorites.includes(id)) {
        favorites = favorites.filter(function(item) {
            return item !== id;
        });
    } else {
        favorites.push(id);
    }

    saveFavorites(favorites);
    return favorites;
}
