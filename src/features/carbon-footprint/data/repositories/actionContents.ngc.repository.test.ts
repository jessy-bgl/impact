import ngcActionContents from "@carbonFootprint/data/ngc-action-contents.json";
import { ActionContentsNgcRepository } from "@carbonFootprint/data/repositories/actionContents.ngc.repository";

describe("ActionContentsNgcRepository", () => {
  const repository = new ActionContentsNgcRepository();
  const [actionId, { path }] = Object.entries(ngcActionContents.actions)[0];

  it("dates the content with the day it was taken from nosgestesclimat.fr", () => {
    const content = repository.fetchActionContent(actionId);

    expect(content?.updatedAt).toBe(ngcActionContents.updatedAt);
    expect(content?.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("links to the action page of nosgestesclimat.fr", () => {
    const content = repository.fetchActionContent(actionId);

    expect(content?.detailsUrl).toBe(
      `https://nosgestesclimat.fr/actions/${path}`,
    );
  });

  it("has no content for an unknown action", () => {
    expect(repository.fetchActionContent("unknown")).toBeUndefined();
  });
});
