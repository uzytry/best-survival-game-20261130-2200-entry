// Embervale — inventory, toasts, and the crafting panel's data.
// One clear job: the small shared bits the HUD and the player logic both read.
import { ITEMS, RECIPES } from './config.js';

export const HOTBAR = ['wood', 'stone', 'fiber', 'berry', 'meat', 'meal', 'torch'];

export function hotbarEntries(inventory) {
  return HOTBAR.map((key) => ({
    key,
    label: ITEMS[key].label,
    color: ITEMS[key].color,
    count: inventory[key] || 0,
  }));
}

export function recipeList() {
  return Object.entries(RECIPES).map(([key, recipe]) => ({
    key,
    ...recipe,
    costText: Object.entries(recipe.cost)
      .map(([item, n]) => `${n} ${ITEMS[item].label}`)
      .join(' + '),
  }));
}

export function makeToasts() {
  const list = [];
  return {
    list,
    push(text, kind = 'info') {
      list.push({ text, kind, life: 3.2 });
      if (list.length > 4) list.shift();
    },
    tick(dt) {
      for (const toast of list) toast.life -= dt;
      while (list.length && list[0].life <= 0) list.shift();
    },
  };
}
