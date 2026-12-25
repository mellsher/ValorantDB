const API_URL = "https://valorant-api.com/v1";

async function getData(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Не удалось загрузить данные. Код: " + response.status);
    }

    const result = await response.json();
    return result.data;
}

export async function getAgents() {
    return await getData(API_URL + "/agents?isPlayableCharacter=true&language=ru-RU");
}

export async function getMaps() {
    return await getData(API_URL + "/maps?language=ru-RU");
}
