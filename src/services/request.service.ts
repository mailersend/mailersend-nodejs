var qs = require('qs');

const HTTP_NO_CONTENT = 204;

export class RequestService {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(apiKey: string, baseUrl: string) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
  }

  protected async post<T>(path: string, data: T): Promise<APIResponse> {
    return this.request("POST", path, data);
  }

  protected async get(path: string, queryParams?: any): Promise<APIResponse> {
    return this.request("GET", path, null, queryParams);
  }

  protected async deleteReq<T>(path: string, data?: T): Promise<APIResponse> {
    return this.request("DELETE", path, data);
  }

  protected async put(path: string, data: any): Promise<APIResponse> {
    return this.request("PUT", path, data);
  }

  private async request(method: "POST" | "GET" | "DELETE" | "PUT", path: string, body?: any, queryParams?: any) {
    const baseUrl = this.baseUrl.endsWith('/') ? this.baseUrl : this.baseUrl + '/';
    const url = new URL(path.replace(/^\//, ''), baseUrl);
    if (queryParams) {
      for (const [key, value] of new URLSearchParams(qs.stringify(queryParams))) {
        url.searchParams.append(key, value);
      }
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: "application/json",
    };
    const init: RequestInit = { method, headers };
    if (body) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }

    const response = await fetch(url, init);
    const result: APIResponse = {
      headers: Object.fromEntries(response.headers.entries()),
      body: await this.parseBody(response),
      statusCode: response.status,
    };

    if (!response.ok) {
      throw result;
    }
    return result;
  }

  private async parseBody(response: Response): Promise<any> {
    if (response.status === HTTP_NO_CONTENT) {
      return '';
    }
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
}

export interface APIResponse {
  headers: any;
  body: any;
  statusCode: number;
}
