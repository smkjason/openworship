/** Returns the element with the given id, checking that it exists and has the expected type. */
export function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.querySelector(`#${id}`);
  if (!(element instanceof type)) {
    throw new TypeError(`Missing element #${id}`);
  }
  return element;
}
