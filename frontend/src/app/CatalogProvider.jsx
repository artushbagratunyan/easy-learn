import { createContext, useContext } from "react";
import { createCatalogApi } from "../services/catalogApi.js";
import { createFixtureCatalog } from "../services/catalogFixtures.js";

const defaultCatalog = import.meta.env.DEV && import.meta.env.MODE === "fixtures"
  ? createFixtureCatalog({ development: true }) : createCatalogApi();
const CatalogContext = createContext(null);

export function CatalogProvider({ catalog = defaultCatalog, initialResources = {}, children }) {
  return <CatalogContext.Provider value={{ catalog, initialResources }}>{children}</CatalogContext.Provider>;
}
export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context) throw new Error("CatalogProvider is required");
  return context;
}
