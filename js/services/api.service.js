
import { API_BASE_URL } from "../config/constants.js";

export async function getData(endpoint) {
    try {
        const response = await fetch(
            `${API_BASE_URL}${endpoint}`
        );

        if (!response.ok) {
            throw new Error(
                `API Error: ${response.status} ${response.statusText}`
            );
        }

        return await response.json();

    } catch (error) {
        console.error("API Request Failed:", error);
        throw error;
    }
}
