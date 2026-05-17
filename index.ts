import * as cheerio from "cheerio";
import { RequestManager } from "./RequestManager.ts";

export class AllManga implements Scraper {
  baseUrl: string = "https://api.allanime.day/api";
  basePageUrl: string = "https://allmanga.to/";
  singlePanelProxyUrl: string = "https://youtu-chan.com/";
  chapterProxyUrl: string = "https://allmanga.to/";

  constructor() {}

  async search(
    query: string,
    options: SearchOptions = {
      countryOrigin: "ALL",
      limit: 100,
      page: 1,
      translationType: "sub",
    },
  ): Promise<SearchResult[]> {
    const extensions = {
      persistedQuery: {
        version: 1,
        sha256Hash:
          "2d48e19fb67ddcac42fbb885204b6abb0a84f406f15ef83f36de4a66f49f651a",
      },
    };

    const url = new URL(this.baseUrl);

    url.searchParams.append(
      "variables",
      JSON.stringify({
        ...options,
        search: {
          query,
          isManga: true,
        },
      }),
    );
    url.searchParams.append("extensions", JSON.stringify(extensions));

    try {
      const request = await RequestManager.get(url.toString(), {
        headers: {
          Referer: "https://allmanga.to/",
        },
      });

      if (!request?.data?.data?.mangas?.edges) {
        throw new Error("Invalid API response structure");
      }

      return request.data.data.mangas.edges;
    } catch (error) {
      console.error("Search failed: ", error);
      return [];
    }
  }

  async fetchRandom(options?: FetchRandomOptions) {
    const extensions = {
      persistedQuery: {
        version: 1,
        sha256Hash:
          "2ad2035e21ca17b8f8bab8e7e879be875cdd4ff4a1bdd89228b50e84ac1425d5",
      },
    };

    const variables = {
      format: "manga",
      allowAdult: options?.allowAdult || false,
      limit: 1000,
    };

    const url = new URL(this.baseUrl);

    url.searchParams.append("variables", JSON.stringify(variables));
    url.searchParams.append("extensions", JSON.stringify(extensions));

    try {
      const request = await RequestManager.get(url.toString(), {
        referrer: "https://allmanga.to/",
        headers: {
          Referer: "https://allmanga.to/",
          mode: "cors",
          credentials: "omit",
        },
      });

      if (!request?.data?.data?.queryRandomRecommendation) {
        throw new Error("Invalid API response structure");
      }

      return request?.data?.data?.queryRandomRecommendation;
    } catch (error) {
      console.error("Search failed: ", error);
      return [];
    }
  }

  async fetchPopular(options?: FetchPopularOptions) {
    const extensions = {
      persistedQuery: {
        version: 1,
        sha256Hash:
          "60f50b84bb545fa25ee7f7c8c0adbf8f5cea40f7b1ef8501cbbff70e38589489",
      },
    };

    const variables = {
      type: "manga",
      size: options?.size || 20,
      dateRange: options?.dateRange || 1,
      page: options?.page || 1,
      allowAdult: options?.allowAdult || false,
      allowUnknown: options?.allowUnknown || false,
      limit: options?.limit || 500,
    };

    const url = new URL(this.baseUrl);

    url.searchParams.append("variables", JSON.stringify(variables));
    url.searchParams.append("extensions", JSON.stringify(extensions));

    try {
      const request = await RequestManager.get(url.toString(), {
        headers: {
          Referer: "https://allmanga.to/",
        },
      });

      if (!request?.data?.data?.queryPopular?.recommendations) {
        throw new Error("Invalid API response structure");
      }

      return request?.data?.data?.queryPopular?.recommendations;
    } catch (error) {
      console.error("Search failed: ", error);
      return [];
    }
  }

  async getCharactersInfo(id: string): Promise<CharacterInfo[]> {
    const variables = {
      search: {
        playId: id,
        format: "manga",
      },
      page: 1,
    };

    const extensions = {
      persistedQuery: {
        version: 1,
        sha256Hash:
          "e58d9bb1ec4e2828b77dce3560176e49fbe578834ea16e0b5024442870b26560",
      },
    };

    const url = new URL(this.baseUrl);

    url.searchParams.append("variables", JSON.stringify(variables));
    url.searchParams.append("extensions", JSON.stringify(extensions));

    const request = await RequestManager.get(url.toString(), {
      headers: {
        Referer: "https://allmanga.to/",
      },
    });

    return request.data.data.characters.edges;
  }

  async getInfo(id: string): Promise<MangaInfo | null> {
    try {
      const pageUrl = this.basePageUrl.concat("manga/", id);

      const variables = {
        _id: id,
        search: { allowAdult: false, allowUnknown: false },
      };
      const extensions = {
        persistedQuery: {
          version: 1,
          sha256Hash:
            "d77781dcf964b97aea0be621dbde430e89e200b58526823ee6010dd11c3ca96a",
        },
      };

      const url = new URL(this.baseUrl);

      url.searchParams.append("variables", JSON.stringify(variables));
      url.searchParams.append("extensions", JSON.stringify(extensions));

      const request = await RequestManager.get(url.toString(), {
        headers: {
          Referer: "https://allmanga.to/",
        },
      });

      return request.data.manga;
    } catch (error) {
      console.error(`getInfo failed for id=${id}:`, error);
      return null;
    }
  }

  async fetchChapterPanels(id: string, chapter: string): Promise<MangaPanel[]> {
    const extensions = {
      persistedQuery: {
        version: 1,
        sha256Hash:
          "a062f1b131dae3d17c1950fad14640d066b988ac10347ed49cfbe70f5e7f661b",
      },
    };

    const variables = {
      mangaId: id,
      translationType: "sub",
      chapterString: chapter,
      limit: 10_0000,
      offset: 0,
    };

    const url = new URL(this.baseUrl);

    url.searchParams.append("variables", JSON.stringify(variables));
    url.searchParams.append("extensions", JSON.stringify(extensions));

    try {
      const request = await RequestManager.get(url.toString(), {
        headers: { Referer: "https://allmanga.to/" },
      });

      const edges = request?.data?.data?.chapterPages?.edges;
      if (!edges || edges.length === 0) {
        throw new Error(`No panels found for chapter ${chapter}`);
      }

      return edges[0].pictureUrls.map((p: any) => ({
        num: p.num,
        url: edges[0].pictureUrlHead.concat(p.url),
      }));
    } catch (error: any) {
      console.error(`Failed chapter ${chapter}:`, error.message);
      return [];
    }
  }

  async fetchPanels(
    id: string,
    stream?: (chapter: string, panels: MangaPanel[]) => void,
  ): Promise<{ chapter: string; panels: MangaPanel[] }[]> {
    const mangaInfo = await this.getInfo(id);
    if (!mangaInfo) {
      console.error("No manga info for", id);
      return [];
    }

    const results = [];

    for (const chapter of mangaInfo.availableChaptersDetail.sub) {
      try {
        const panels = await this.fetchChapterPanels(id, chapter);
        results.push({ chapter, panels });
        if (stream) stream(chapter, panels);
      } catch (err: any) {
        console.error(`Skipping chapter ${chapter}:`, err.message);
      }
    }

    return results;
  }

  async downloadPanel(panelUrl: string): Promise<Buffer | null> {
    try {
      const request = await RequestManager.getAsBuf(panelUrl, {
        headers: { Referer: this.singlePanelProxyUrl },
      });

      return Buffer.from(request);
    } catch (error: any) {
      console.error(`Failed download panel ${panelUrl}:`, error.message);
      return null;
    }
  }
}

export interface SearchResult {
  _id: string;
  name: string;
  englishName: string;
  nativeName: string;
  thumbnail: string;
  lastChapterInfo: {
    sub: {
      chapterString: string;
      pictureUrlsProcessed: number;
    };
    raw: {
      chapterString: number;
      pictureUrlsProcessed: number;
    };
  };
  lastChapterDate: {
    sub: {
      year: number;
      month: number;
      date: number;
      minute: number;
      hour: number;
    };
    raw: {
      hour: number;
      minute: number;
      year: number;
      month: number;
      date: number;
    };
  };
  chapterCount: string;
  volumes: null;
  type: null;
  season: {
    quarter: string;
    year: number;
  };
  score: string;
  airedStart: {
    year: number;
    month: number;
    date: number;
  };
  availableChapters: {
    sub: number;
    raw: number;
  };
  lastUpdateEnd: string;
  slugTime: null;
  countryOfOrigin: string;
  characterCount: string;
}

export interface CharacterInfo {
  name: {
    full: string;
    native: string;
  };
  anilistId: number;
  image: {
    large: string;
    medium: string;
  };
  role: string;
  views: number;
  userScoreCount: number;
  userScoreAverValue: number;
  likesCount: number;
  dislikesCount: number;
  commentCount: number;
  reviewCount: number;
}

export interface RequestResponse<T = any> {
  data: T;
  status: number;
}

export interface SearchOptions {
  limit: number;
  page: number;
  translationType: "sub" | "dub";
  countryOrigin: "ALL";
}

export interface FetchRandomOptions {
  allowAdult: boolean;
}

export interface MangaInfo {
  _id: string;
  name: string;
  englishName: string;
  nativeName: string;

  thumbnail: string;
  thumbnails: string[];

  description: string;

  status: string;
  countryOfOrigin: string;

  isAdult?: boolean;
  chapterCount: string;
  volumes: string | null;

  season: {
    quarter: string;
    year: number;
  };

  score: number;
  averageScore: number;

  airedStart: DateParts;
  airedEnd: DateParts;

  lastChapterInfo: ChapterInfo;
  lastChapterDate: ChapterDate;

  availableChapters: {
    sub: number;
    raw: number;
  };

  availableChaptersDetail: {
    sub: string[];
    raw: string[];
  };

  authors: string[];
  genres: string[];
  tags: string[];

  altNames: string[];

  magazine: string;

  broadcastInterval: string;

  relatedShows: RelatedShow[];
  relatedMangas: RelatedManga[];

  characters: CharacterInfo[];

  banner: string;

  lastUpdateEnd: string;

  pageStatus: {
    _id: string;
    notes?: any;
    pageId: string;
    showId: string;
    views: string;
    likesCount: string;
    commentCount: string;
    dislikesCount: string;
    reviewCount: string;
    userScoreCount: string;
    userScoreTotalValue: number;
    userScoreAverValue: number;
  };
}

export interface DateParts {
  year: number;
  month: number;
  date: number;
}

export interface ChapterInfo {
  sub: ChapterDetail;
  raw: ChapterDetail;
}

export interface ChapterDetail {
  chapterString: string;
  pictureUrlsProcessed: number;
}

export interface ChapterDate {
  sub: DateTimeParts;
  raw: DateTimeParts;
}

export interface DateTimeParts extends DateParts {
  hour: number;
  minute: number;
}

export interface RelatedShow {
  relation: string;
  showId: string;
}

export interface RelatedManga {
  relation: string;
  mangaId: string;
}

export interface MangaPanel {
  num: string;
  url: string;
}

export interface ChapterMangaPanel {
  chapter: number;
  panels: MangaPanel[];
}

export interface FetchPopularOptions {
  size?: number;
  dateRange?: number;
  page?: number;
  allowAdult?: boolean;
  allowUnknown?: boolean;
  limit?: number;
}

export interface Popular {
  anyCard: {
    _id: string;
    name: string;
    englishName: string;
    nativeName: string;
    thumbnail: string;
    airedStart: { year: number };
    availableEpisodes: any;
    score: any;
    lastEpisodeDate: any;
    lastChapterDate: {
      sub: {
        year?: number;
        month?: number;
        date?: number;
        minute?: number;
        hour?: number;
      };
      raw: {
        hour?: number;
        minute?: number;
        year?: number;
        month?: number;
        date?: number;
      };
    };
    availableChapters: {
      sub?: number;
      raw?: number;
    };
  };
  pageStatus: {
    _id: string;
    views: string;
    showId: string;
    rangeViews: string;
    isManga: boolean;
  };
}

export abstract class Scraper {
  abstract baseUrl: string;
  abstract search(
    query: string,
    options: SearchOptions,
  ): Promise<SearchResult[]>;
  abstract getCharactersInfo(id: string): Promise<CharacterInfo[] | null>;
  abstract getInfo(id: string): Promise<MangaInfo | null>;
}
