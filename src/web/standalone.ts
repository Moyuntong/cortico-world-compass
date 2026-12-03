import { mountCompass, type CompassDataFile } from './client.ts';

mountCompass(document.body, async <T>(file: CompassDataFile): Promise<T> => {
  const response = await fetch('./' + file);
  if (!response.ok) throw new Error(String(response.status));
  return await response.json() as T;
});
