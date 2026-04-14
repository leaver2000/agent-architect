import { writable, get } from 'svelte/store';
import { db } from '$lib/db/index';
import type { AbstractAgentDef } from '$lib/export/types';

export const abstractTypesStore = writable<AbstractAgentDef[]>([]);

export async function loadAbstractTypes(): Promise<void> {
  const rows = await db.abstractTypes.orderBy('name').toArray();
  abstractTypesStore.set(rows as AbstractAgentDef[]);
}

export async function addAbstractType(
  def: Omit<AbstractAgentDef, 'id' | 'createdAt'>,
): Promise<string> {
  const id = crypto.randomUUID();
  const full: AbstractAgentDef = {
    ...def,
    id,
    createdAt: new Date().toISOString().split('T')[0],
  };
  await db.abstractTypes.add(full as never);
  abstractTypesStore.update((defs) => [...defs, full].sort((a, b) => a.name.localeCompare(b.name)));
  return id;
}

export async function updateAbstractType(
  id: string,
  patch: Partial<Omit<AbstractAgentDef, 'id' | 'createdAt'>>,
): Promise<void> {
  await db.abstractTypes.update(id, patch as never);
  abstractTypesStore.update((defs) =>
    defs.map((d) => (d.id === id ? { ...d, ...patch } : d)),
  );
}

export async function removeAbstractType(id: string): Promise<void> {
  await db.abstractTypes.delete(id);
  abstractTypesStore.update((defs) => defs.filter((d) => d.id !== id));
}

// For JSON import — replaces all abstract types
export async function setAbstractTypes(types: AbstractAgentDef[]): Promise<void> {
  await db.transaction('rw', db.abstractTypes, async () => {
    await db.abstractTypes.clear();
    if (types.length > 0) await db.abstractTypes.bulkAdd(types as never[]);
  });
  abstractTypesStore.set(types);
}

// Compatibility shim — no longer writes to localStorage
export function saveAbstractTypes(): void { /* no-op, DB handles persistence */ }
