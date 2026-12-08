
console.log("ELSEWHERE JavaScript is running!");

const API_URL = "https://api.restcountries.com/countries/v5?limit=100";

const API_KEY = "rc_live_2062555572df4c9eb813d458011187ab";


const countriesContainer = document.getElementById("countries-container");
const loadingMessage = document.getElementById("loading-message");
const errorMessage = document.getElementById("error-message");
const emptyMessage = document.getElementById("empty-message");

const searchInput = document.getElementById("search-input");
const regionFilter = document.getElementById("region-filter");
const sortFilter = document.getElementById("sort-filter");

const favoritesContainer = document.getElementById("favorites-container");
const favoritesEmpty = document.getElementById("favorites-empty");

const detailsSection = document.getElementById("country-details");
const detailCountryName = document.getElementById("detail-country-name");
const detailContent = document.getElementById("country-detail-content");
const borderCountries = document.getElementById("border-countries");

const compareOne = document.getElementById("compare-country-one");
const compareTwo = document.getElementById("compare-country-two");

const refreshButton = document.getElementById("refresh-button");


let countries = [];
let favorites = JSON.parse(localStorage.getItem("elsewhereFavorites")) || [];
let compareCountries = [];


function formatNumber(number) {
    return Number(number || 0).toLocaleString("en-IN");
}

function saveFavorites() {
    localStorage.setItem("elsewhereFavorites", JSON.stringify(favorites));
}


// Fetch countries from REST Countries API v5
async function fetchCountries() {

    loadingMessage.classList.remove("hidden");
    errorMessage.classList.add("hidden");
    emptyMessage.classList.add("hidden");

    countriesContainer.innerHTML = "";

    try {
        let allCountries = [];
        let offset = 0;
        let hasMore = true;

        // Fetch countries in pages of 100
        while (hasMore) {

            const response = await fetch(
                `${API_URL}&offset=${offset}`,
                {
                    headers: {
                        "Authorization": `Bearer ${API_KEY}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error("Unable to fetch country data");
            }

            const result = await response.json();

            const pageCountries = result.data.objects;

            allCountries = allCountries.concat(pageCountries);

            hasMore = result.data.meta.more;
            offset += 100;
        }

        // Convert API data into the format used by our project
        countries = allCountries.map(country => {

            const languageList = {};

            (country.languages || []).forEach(language => {
                languageList[language.iso_639_3] =
                    language.english_name || language.native_name;
            });

            return {
                name: {
                    common: country.names.common,
                    official: country.names.official
                },

                flags: {
                    png: country.flag.url_png,
                    svg: country.flag.url_svg,
                    alt: country.flag.description
                },

                population: country.population || 0,

                capital: (country.capitals || []).map(
                    capital => capital.name
                ),

                region: country.region,

                area: country.area?.kilometers || 0,

                cca3: country.codes.alpha_3,

                borders: country.borders || [],

                currencies: country.currencies || {},

                languages: languageList,

                maps: {
                    googleMaps: country.links?.google_maps
                }
            };
        });

        // Sort countries alphabetically
        countries.sort((a, b) =>
            a.name.common.localeCompare(b.name.common)
        );

        loadingMessage.classList.add("hidden");

        displayCountries();
        displayFavorites();

        console.log("Countries loaded:", countries.length);

    } catch (error) {

        console.error("Country API error:", error);

        loadingMessage.classList.add("hidden");
        errorMessage.classList.remove("hidden");
    }
}


function createCountryCard(country, isFavoriteSection = false) {
    const countryCode = country.cca3;
    const isSaved = favorites.includes(countryCode);

    return `
        <article class="bg-white rounded-2xl overflow-hidden border border-[#203D32]/10 hover:-translate-y-1 transition duration-300">

            <div class="h-44 bg-[#EAE8DE]">
                <img
                    src="${country.flags.png}"
                    alt="${country.flags.alt || country.name.common + ' flag'}"
                    class="w-full h-full object-cover"
                    loading="lazy"
                >
            </div>

            <div class="p-6">

                <p class="text-xs uppercase tracking-widest text-[#D66B43] mb-2">
                    ${country.region || "Other"}
                </p>

                <h3 class="text-2xl font-['Fraunces'] font-semibold mb-4">
                    ${country.name.common}
                </h3>

                <div class="space-y-2 text-sm text-[#203D32]/70">
                    <p>Population: ${formatNumber(country.population)}</p>
                    <p>Capital: ${country.capital?.[0] || "N/A"}</p>
                </div>

                <div class="flex gap-2 mt-6">

                    <button
                        data-action="details"
                        data-code="${countryCode}"
                        class="flex-1 bg-[#203D32] text-white py-3 rounded-lg text-sm hover:bg-[#D66B43] transition"
                    >
                        View Details
                    </button>

                    <button
                        data-action="favorite"
                        data-code="${countryCode}"
                        class="px-4 border border-[#203D32]/20 rounded-lg"
                        aria-label="Toggle favorite"
                    >
                        ${isSaved ? "♥" : "♡"}
                    </button>

                    ${isFavoriteSection ? `
                        <button
                            data-action="compare"
                            data-code="${countryCode}"
                            class="px-4 border border-[#203D32]/20 rounded-lg"
                            aria-label="Add to comparison"
                        >
                            +
                        </button>
                    ` : ""}

                </div>
            </div>
        </article>
    `;
}

function displayCountries() {
    const searchText = searchInput.value.toLowerCase();
    const selectedRegion = regionFilter.value;
    const selectedSort = sortFilter.value;

    let filteredCountries = countries.filter(country => {
        const matchesName = country.name.common
            .toLowerCase()
            .includes(searchText);

        const matchesRegion =
            selectedRegion === "all" ||
            country.region === selectedRegion;

        return matchesName && matchesRegion;
    });

    if (selectedSort === "population-high") {
        filteredCountries.sort((a, b) => b.population - a.population);
    }

    if (selectedSort === "population-low") {
        filteredCountries.sort((a, b) => a.population - b.population);
    }

    if (selectedSort === "area-high") {
        filteredCountries.sort((a, b) => b.area - a.area);
    }

    if (selectedSort === "area-low") {
        filteredCountries.sort((a, b) => a.area - b.area);
    }

    countriesContainer.innerHTML = filteredCountries
        .map(country => createCountryCard(country))
        .join("");

    emptyMessage.classList.toggle("hidden", filteredCountries.length > 0);
}

function displayFavorites() {
    const favoriteCountries = countries.filter(country =>
        favorites.includes(country.cca3)
    );

    favoritesContainer.innerHTML = favoriteCountries
        .map(country => createCountryCard(country, true))
        .join("");

    favoritesEmpty.classList.toggle("hidden", favoriteCountries.length > 0);
}

function toggleFavorite(countryCode) {
    if (favorites.includes(countryCode)) {
        favorites = favorites.filter(code => code !== countryCode);
    } else {
        favorites.push(countryCode);
    }

    saveFavorites();
    displayCountries();
    displayFavorites();
}

function showCountryDetails(countryCode) {
    const country = countries.find(item => item.cca3 === countryCode);

    if (!country) return;

    detailCountryName.textContent = country.name.common;

    const currencies = Object.values(country.currencies || {})
        .map(currency => currency.name)
        .join(", ") || "N/A";

    const languages = Object.values(country.languages || {})
        .join(", ") || "N/A";

    detailContent.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">

            <img
                src="${country.flags.png}"
                alt="${country.name.common} flag"
                class="w-full rounded-2xl bg-white object-contain"
            >

            <div class="bg-white rounded-2xl p-8 space-y-4">

                <p><strong>Official name:</strong> ${country.name.official}</p>
                <p><strong>Region:</strong> ${country.region}</p>
                <p><strong>Capital:</strong> ${country.capital?.[0] || "N/A"}</p>
                <p><strong>Population:</strong> ${formatNumber(country.population)}</p>
                <p><strong>Area:</strong> ${formatNumber(country.area)} km²</p>
                <p><strong>Currencies:</strong> ${currencies}</p>
                <p><strong>Languages:</strong> ${languages}</p>

                <a
                    href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(country.name.common)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-block text-[#D66B43] underline"
                >
                    View on Google Maps
                </a>

            </div>
        </div>
    `;

    const neighbors = countries.filter(item =>
        country.borders?.includes(item.cca3)
    );

    borderCountries.innerHTML = `
        <h3 class="text-xl font-semibold mb-4">Border countries</h3>

        <div class="flex flex-wrap gap-3">
            ${neighbors.length
                ? neighbors.map(neighbor => `
                    <button
                        data-action="details"
                        data-code="${neighbor.cca3}"
                        class="px-4 py-2 bg-[#EAE8DE] rounded-full hover:bg-[#D66B43] hover:text-white transition"
                    >
                        ${neighbor.name.common}
                    </button>
                `).join("")
                : "<p>No land borders available.</p>"
            }
        </div>
    `;

    detailsSection.classList.remove("hidden");
    detailsSection.scrollIntoView({ behavior: "smooth" });
}

function addToComparison(countryCode) {
    if (compareCountries.includes(countryCode)) return;

    if (compareCountries.length === 2) {
        compareCountries.shift();
    }

    compareCountries.push(countryCode);

    displayComparison();

    document.getElementById("compare").scrollIntoView({
        behavior: "smooth"
    });
}

function displayComparison() {
    const selectedCountries = compareCountries.map(code =>
        countries.find(country => country.cca3 === code)
    );

    const boxes = [compareOne, compareTwo];

    boxes.forEach((box, index) => {
        const country = selectedCountries[index];

        if (!country) {
            box.innerHTML = `<p class="text-[#203D32]/50">Select another country from your favorites.</p>`;
            return;
        }

        box.innerHTML = `
            <img
                src="${country.flags.png}"
                alt="${country.name.common} flag"
                class="w-full h-32 object-contain mb-5"
            >

            <h3 class="text-2xl font-['Fraunces'] font-semibold mb-5">
                ${country.name.common}
            </h3>

            <div class="space-y-3 text-sm">
                <p>Population: ${formatNumber(country.population)}</p>
                <p>Area: ${formatNumber(country.area)} km²</p>
                <p>Region: ${country.region}</p>
                <p>Capital: ${country.capital?.[0] || "N/A"}</p>
            </div>
        `;
    });
}
countriesContainer.addEventListener("click", handleCountryClick);
favoritesContainer.addEventListener("click", handleCountryClick);

function handleCountryClick(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const countryCode = button.dataset.code;

    if (action === "favorite") {
        toggleFavorite(countryCode);
    }

    if (action === "details") {
        showCountryDetails(countryCode);
    }

    if (action === "compare") {
        if (favorites.includes(countryCode)) {
            addToComparison(countryCode);
        }
    }
}

searchInput.addEventListener("input", displayCountries);
regionFilter.addEventListener("change", displayCountries);
sortFilter.addEventListener("change", displayCountries);

refreshButton.addEventListener("click", fetchCountries);

fetchCountries();
