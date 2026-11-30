import { useEffect, useState } from "react";
import { useCatalog } from "../app/CatalogProvider.jsx";
import { startResourceRequest } from "../services/resourceRequest.js";

export function useCatalogResource(key, load) {
  const { catalog, initialResources } = useCatalog();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState(() => initialResources[key]
    ? { ...initialResources[key], key } : { key, status: "loading" });
  useEffect(() => {
    return startResourceRequest({ key, catalog, load, onState: setState });
    // A key names every route parameter used by its page loader; loaders are module constants.
  }, [key, catalog, revision, load]);
  return { ...(state.key === key ? state : { key, status: "loading" }),
    retry: () => setRevision((value) => value + 1) };
}
