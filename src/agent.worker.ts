import { StaticModel } from "mini-semantic-search";
import weights from "mini-semantic-search/models/potion-base-8M.bin?url";
import { rank, type RequestData } from "./rank";

self.onmessage = async ({ data }: MessageEvent<RequestData>) => {
  try {
    const model = await StaticModel.load(weights);
    self.postMessage(rank(model, data));
  } catch {
    self.postMessage(null);
  }
};
