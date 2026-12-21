/*
API key included for demo purposes, free, read-only, public movie API, otherwise wouldn't be here
*/

const apiKey = "973ad735564a942c02b13be685b43bb7";

const api = "https://api.themoviedb.org/3/";

const imgUrl = "https://image.tmdb.org/t/p/";


const options = {
    method: 'GET',
    headers: {
        accept: 'application/json',
    }
};

async function makeAPICall(urlExtension, query) {
    const newURL = `${api}${urlExtension}?api_key=${apiKey}&${query}`;
    const result = await fetch(newURL, options);
    return result.json();
}

async function moviePopular(page) {
    const pageNum = page || 1;
    const urlExtension = "movie/popular";
    const requiredQuery = `language=en-US&page=${pageNum}`;
    return await makeAPICall(urlExtension, `${requiredQuery}`);
}

async function peoplePopular(page) {
    const pageNum = page || 1;
    const urlExtension = "person/popular";
    const requiredQuery = `language=en-US&page=${pageNum}`;
    return await makeAPICall(urlExtension, `${requiredQuery}`);
}

async function tvPopular(page) {
    const pageNum = page || 1;
    const urlExtension = "tv/popular";
    const requiredQuery = `language=en-US&page=${pageNum}`;
    return await makeAPICall(urlExtension, `${requiredQuery}`);
}

async function movieDetails(movieId) {
    const urlExtension = `movie/${movieId}`;
    const requiredQuery = "language=en-US";
    return await makeAPICall(urlExtension, `${requiredQuery}`);
}

async function movieImages(movieId) {
    const urlExtension = `movie/${movieId}/images`;
    return await makeAPICall(urlExtension, "");
}

async function movieCredits(movieId) {
    const urlExtension = `movie/${movieId}/credits`;
    return await makeAPICall(urlExtension, "language=en-US");
}

async function movieSearch(searchTerm, page) {
    const pageNum = page || 1;
    const urlExtension = "search/movie";
    const requiredQuery = `include_adult=false&language=en-US&page=${pageNum}`;
    const query = `query=${searchTerm}`;
    return await makeAPICall(urlExtension, `${requiredQuery}&${query}`);
}

async function peopleSearch(searchTerm, page) {
    const pageNum = page || 1;
    const urlExtension = "search/person";
    const requiredQuery = `include_adult=false&language=en-US&page=${pageNum}`;
    const query = `query=${searchTerm}`;
    return await makeAPICall(urlExtension, `${requiredQuery}&${query}`);
}

async function tvSearch(searchTerm, page) {
    const pageNum = page || 1;
    const urlExtension = "search/tv";
    const requiredQuery = `include_adult=false&language=en-US&page=${pageNum}`;
    const query = `query=${searchTerm}`;
    return await makeAPICall(urlExtension, `${requiredQuery}&${query}`);
}

async function personDetails(personId) {
    const urlExtension = `person/${personId}`;
    const requiredQuery = "language=en-US";
    return await makeAPICall(urlExtension, `${requiredQuery}`);
}

async function personImages(personId) {
    const urlExtension = `person/${personId}/images`;
    return await makeAPICall(urlExtension, "");
}

async function personCombinedCredits(personId) {
    const urlExtension = `person/${personId}/combined_credits`;
    return await makeAPICall(urlExtension, `language=en-US`);
}

async function tvDetails(tvId) {
    const urlExtension = `tv/${tvId}`;
    const requiredQuery = "language=en-US";
    return await makeAPICall(urlExtension, `${requiredQuery}`);
}

async function tvImages(seriesId) {
    const urlExtension = `tv/${seriesId}/images`;
    return await makeAPICall(urlExtension, "");
}

async function tvCredits(tvId) {
    const urlExtension = `tv/${tvId}/credits`;
    return await makeAPICall(urlExtension, "language=en-US");
}

function queryStringToJson(queryString) {
    if (queryString.startsWith("?")) {
        queryString = queryString.substring(1);
    }
    const pairs = queryString.split('&');
    const result = pairs.reduce((acc, pair) => {
        const queryPair = pair.split("=");
        acc[queryPair[0]] = queryPair[1];
        return acc;
    }, {});
    return result;
}
