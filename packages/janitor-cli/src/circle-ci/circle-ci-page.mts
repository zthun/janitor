import { cloneDeep, isUndefined, omitBy } from "lodash-es";

/**
 * One page of results from the CircleCI API.
 *
 * Requests that return a `next_page_token` have more pages available. Use the
 * token to fetch the next page.
 *
 * https://circleci.com/docs/api/v2/index.html#tag/Pipeline/operation/listWorkflowsByPipelineId
 */
export interface IZCirclePage<T> {
  /**
   * The items on this page.
   */
  items?: T[];

  /**
   * The token for the next page of results, or `null` when there are no more
   * pages.
   */
  next_page_token?: string | null;
}

/**
 * Builds models of pages of CircleCI results.
 */
export class ZCirclePageBuilder<T> {
  private _page: IZCirclePage<T> = { items: [] };

  public items(items: T[]): this {
    this._page.items = items;
    return this;
  }

  public nextPageToken(token: string | null): this {
    this._page.next_page_token = token;
    return this;
  }

  public build(): IZCirclePage<T> {
    const clone = cloneDeep(this._page);
    return omitBy(clone, isUndefined) as IZCirclePage<T>;
  }
}
