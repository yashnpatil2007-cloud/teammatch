import { createContext, useContext, useState, useCallback } from 'react';
import { entityApi } from '../services/api';

const EntityContext = createContext(null);

const STORAGE_KEY = 'teammatch_entity';

export const EntityProvider = ({ children }) => {
  const [selectedEntity, setSelectedEntity] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const selectEntity = useCallback((entity) => {
    if (!entity) return;
    setSelectedEntity(entity);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entity));
    } catch {}
  }, []);

  const clearEntity = useCallback(() => {
    setSelectedEntity(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  const loadEntity = useCallback(async (slugOrId) => {
    if (!slugOrId) return null;
    const data = await entityApi.get(slugOrId);
    selectEntity(data);
    return data;
  }, [selectEntity]);

  return (
    <EntityContext.Provider value={{ selectedEntity, selectEntity, clearEntity, loadEntity }}>
      {children}
    </EntityContext.Provider>
  );
};

export const useEntity = () => useContext(EntityContext);
