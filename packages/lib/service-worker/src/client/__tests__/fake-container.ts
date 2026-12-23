/** Stands in for `navigator.serviceWorker`, which jsdom doesn't have. */
export class FakeContainer extends EventTarget {
  controller: object | null;
  registration = {
    installing: null as EventTarget | null,
    waiting: null as EventTarget | null,
    active: null as object | null,
    update: vi.fn(() => Promise.resolve(this.registration)),
  };

  get ready() {
    return Promise.resolve(this.registration);
  }

  constructor(controller: object | null) {
    super();
    this.controller = controller;
    this.registration.active = controller;
  }

  /** A new worker takes over the page. */
  takeOver() {
    this.controller = this.registration.active = {};
    this.dispatchEvent(new Event('controllerchange'));
  }
}

export const stubContainer = (controller: object | null = {}) => {
  const container = new FakeContainer(controller);

  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: container,
  });

  return container;
};
