const titles = [
  [157336, "interstellar", "Interstellar", 2014, "Sci-Fi", 169, "Christopher Nolan", "A pilot leaves his children behind on a failing Earth to lead a mission through a wormhole near Saturn."],
  [496243, "parasite", "Parasite", 2019, "Thriller", 132, "Bong Joon Ho", "One tutoring job gives the Kim family a foothold in a wealthy Seoul household. Soon, everyone has a role to play."],
  [194, "amelie", "Amélie", 2001, "Romance", 122, "Jean-Pierre Jeunet", "A Parisian waitress makes a game of quietly changing other people’s lives, until a stranger’s photo album draws her into a mystery of her own."],
  [155, "dark-knight", "The Dark Knight", 2008, "Crime", 152, "Christopher Nolan", "Gotham’s fragile truce unravels when a criminal in smeared clown makeup starts setting the rules."],
  [129, "spirited-away", "Spirited Away", 2001, "Animation", 125, "Hayao Miyazaki", "Chihiro takes a job in a bathhouse for spirits to rescue her parents and find her way home."],
  [244786, "whiplash", "Whiplash", 2014, "Drama", 106, "Damien Chazelle", "An ambitious jazz drummer wins a seat in a conservatory ensemble and comes under the eye of its ruthless conductor."],
  [313369, "la-la-land", "La La Land", 2016, "Musical", 128, "Damien Chazelle", "An aspiring actress and a jazz pianist fall in love in Los Angeles as their careers begin to pull them in different directions."],
  [579974, "rrr", "RRR", 2022, "Action", 187, "S. S. Rajamouli", "In colonial Delhi, two strangers forge a friendship while their secret missions put them on opposite sides."],
  [693134, "dune", "Dune: Part Two", 2024, "Sci-Fi", 166, "Denis Villeneuve", "On the sands of Arrakis, Paul Atreides joins Chani and the Fremen as a war for the future of their world begins."],
  [27205, "inception", "Inception", 2010, "Sci-Fi", 148, "Christopher Nolan", "A thief who enters other people’s dreams takes a job that requires him to plant a single idea."],
  [680, "pulp-fiction", "Pulp Fiction", 1994, "Crime", 154, "Quentin Tarantino", "Two hitmen, a boxer and a gangster’s wife keep crossing paths over a handful of strange days in Los Angeles."],
  [120467, "grand-budapest", "The Grand Budapest Hotel", 2014, "Comedy", 100, "Wes Anderson", "A lobby boy follows his concierge into a dispute over a stolen painting, a family fortune and a murder."],
  [545611, "everything-everywhere", "Everything Everywhere All at Once", 2022, "Sci-Fi", 140, "Daniel Kwan and Daniel Scheinert", "An exhausted laundromat owner finds herself jumping between the lives she could have led, all while trying to reach her daughter."],
  [550, "fight-club", "Fight Club", 1999, "Drama", 139, "David Fincher", "An insomniac and a soap salesman start an underground fight club that grows beyond their control."],
  [324857, "spider-verse", "Spider-Man: Into the Spider-Verse", 2018, "Animation", 117, "Bob Persichetti, Peter Ramsey and Rodney Rothman", "Brooklyn teenager Miles Morales meets other Spider-People just as their separate worlds begin to collide."],
];

export const films = titles.map(([id, slug, title, year, genre, minutes, director, plot]) => ({
  id: `tmdb-${id}`, slug, title, year, genre, minutes, director, plot, type: "movie",
  poster: `/films/${slug}.jpg`,
}));

export const featuredFilms = ["la-la-land", "dune", "interstellar", "dark-knight", "grand-budapest"].map(slug => films.find(film => film.slug === slug));

export const runtime = minutes => `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

export function asEntry(film) {
  return { id: film.id, title: film.title, type: film.type, poster: film.poster, year: film.year };
}
